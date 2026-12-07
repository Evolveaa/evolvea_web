# Evolvea web — redesign plan (novy-dizajn)

Status: **implemented on `novy-dizajn`** (P1–P8, 2026-12-04). Written as an
implementation plan against `novy-dizajn` @ `c2e279c` and `evolvea_app` (Vite SPA);
§8 records what the implementation changed and what is still open.

- **Old platform (this repo):** Next.js 16 App Router, React 19, Supabase + RLS,
  next-intl (sk/en/de, cookie `NEXT_LOCALE`, no URL prefix), 73 built-in exercises
  in 13 task types, parent area, player, therapist portal, auth.
- **New version:** `/Users/stefanec/STU_FIIT/Projects/evolvea_app` — 20 guided
  parent–child conversation exercises (135 questions, 6 tiered model answers each)
  and the binding design system: `design/DESIGN.md`, `docs/PRODUCT.md`,
  `docs/COMPONENTS.md`, `src/components`, `src/styles`.
- **Owner decision:** rebuild the web on the new design and IA; add the 20
  conversation exercises as a new exercise type; keep everything valuable from
  the old platform; restyle the therapist portal and auth with the new tokens and
  components. **The landing page (`app/page.tsx` + `app/globals.css` + landing
  components) stays exactly as it is.** The mobile app (Capacitor) is out of scope.

---

## 0. Key decisions (read first)

| # | Decision | Why |
|---|---|---|
| D1 | Parent IA = **4 tabs: Cvičenia · Pokrok · Správy · Profil**. Plán and Metodika stop being tabs and become sub-screens. | Max 4 tabs. Product brief: one primary action per screen. |
| D2 | **No schema migration.** Conversation exercises are 20 built-in `exercises` rows (`slug cv-01 … cv-20`, `modality = 'guided'`, domain mapped from area), sessions go into the existing `sessions` table. | The existing enums, RLS and FKs already cover it (verified, §2.7). |
| D3 | The DB row carries a **compact content descriptor** (`content.type = "conversation"`). The full bilingual text lives in the repo (`content/exercises/conversation/{sk,en}/cv-NN.json`) and is loaded server-side by slug. | Full text is ~35 KB per exercise (sk + en, 677 KB in total). `getLibrary()` does `select("*")` on every library and plan-builder load, so putting the text in `content` would add ~700 KB to each of those queries. |
| D4 | Conversation sessions record **`score_correct = null`, `score_total = null`**. Tiers go to `detail.conversation` only, never into `detail.items`. | Tiers are not a score (DESIGN rule 4/5). `app/(therapist)/therapist/families/[childId]/page.tsx:117` averages every session with `score_total > 0` without checking `score_correct`, so a non-null total would count as 0 %. `trickyItems` / `trickyByExercise` would read anything under `detail.items`. |
| D5 | **Parent-facing UI shows no scores, percentages, streaks, rings or confetti.** All of that stays recorded, and therapists still see it. | DESIGN rules 3–5. The owner chose the new version. |
| D6 | **Content language = UI language when available**: `sk → sk`, `en → en`, `de → sk`. A small note is shown for de. All of this lives in one function, `contentLangFor()`. | The 73 old exercises are Slovak in every locale by design. The conversation content exists only in sk and en. |
| D7 | The DS CSS is **scoped under a `.ev` root class with `:where(.ev)`** instead of `:root`/`html`/`body`. `globals.css` is not touched. | `globals.css` is loaded globally by the root layout (landing). App Router keeps stylesheets after client navigation, so unscoped DS `body`/`h1` rules would leak onto the landing. `:where()` keeps DS specificity identical to the original. |
| D8 | Rename the 7 DS classes that collide with legacy CSS (`btn`, `icon-btn`, `chip`, `num`, `sr-only`, `player-wrap`, `is-active`). Prefix the conversation player classes `player-*` → `cvp-*`. | Computed collision set (§4.3). |
| D9 | **The old `styles/app.css` is frozen** until the final package (P8). The 13 task components keep using it. Packages add their own CSS files only. | Strict file ownership. No two packages edit one CSS file. |
| D10 | **Messages are split into one directory per new namespace** (`messages/<ns>/{sk,en,de}.json`) and merged in `i18n/request.ts`. The base `messages/{sk,en,de}.json` is frozen until P8. | Strict file ownership on i18n. |
| D11 | Resuming an unfinished conversation keeps a **local draft** (`localStorage`, per child). Only finished sessions are written to Supabase. | Keeps the new player's resume behaviour without a write per tap. Every session query filters `completed_at is not null`. |
| D12 | The browser-history step guard of the SPA player is **dropped** on the web. Back = in-app button / Esc / close dialog. The draft makes leaving lossless. | The Next App Router owns `history.state` (`__NA`, tree). Custom `pushState` entries can force reloads on popstate. |
| D13 | Free play: parents may start any conversation exercise (age-filtered). The 73 old exercises stay **plan-only** (therapist-prescribed). A free conversation session links to the active plan item if one exists for that exercise. | Matches both products. `buildWeekOverview` matches sessions by `exercise_id`, so it counts toward the weekly plan automatically. |

---

## 1. Parent IA and screens

### 1.1 Navigation

| Tab | Route | Icon (DS) | Replaces |
|---|---|---|---|
| **Cvičenia** (home) | `/app` | `book-open` | old Dnes (`/app`) + Plán (`/app/plan`) + new Home |
| **Pokrok** | `/app/progress` | `bars` | old Pokrok + new Pokrok |
| **Správy** | `/app/messages` | `chat` (new icon) + unread dot | old Správy |
| **Profil** | `/app/profile` | `user` (new icon) | old Profil dieťaťa (`/app/child`), subscription, settings, O metóde, old Metodika |

Sub-screens keep the tab bar. Only the exercise detail and the player hide it:
`/app/plan` (Celý plán), `/app/conversation/[slug]` (exercise detail, no tab bar),
`/app/profile/about` (O metóde), `/app/checkout` (mock gateway).
Player routes live in the `(player)` group: `/app/play/[slug]` (free conversation),
`/app/exercise/[planItemId]` (plan item, any type), `/therapist/preview/[exerciseId]`.

Redirects (implemented as `redirect()` in the old page files, so `next.config.ts` is untouched):
`/app/child → /app/profile`, `/app/metodika → /app/profile/about#metodika`.

Shell (DS `TabShell` port, §4): phone = bottom tab bar (4 equal tabs, 50 + safe area);
tablet = top bar 56 with wordmark and text tabs; desktop = left rail 232. The unread
count shows as an 8px `--accent` dot plus visually hidden text (no red). The language
switcher, theme toggle, user name and sign-out move out of the chrome into Profil.

### 1.2 Cvičenia (home) — `/app` (server component)

```
greeting (foot, Europe/Bratislava time)          [child pill ▾] [Vek 7 rokov ▾]
Cvičenia (large)
[trial / expired Note — only when not active]
┌ Recommended card ────────────────────────────┐   priority:
│ OVERLINE  title  meta        [Primary button] │   1 local draft (client upgrade)
└───────────────────────────────────────────────┘   2 next item of the therapist's daily dose
Od logopéda dnes                        1 z 3       3 next not-done conversation for the age
  rows: dose items (remaining → chevron, done today → check)   4 all-done state
  "Celý plán ›" (text link → /app/plan)
Príbehy a porozumenie                   1 z 4
  rows (conversation exercises of this area for the age filter)
Logika a uvažovanie / Slová a hlásky / Emócie a vzťahy / Premýšľanie o vlastnom myslení
```

Data (one `Promise.all`):

| Need | Source |
|---|---|
| active child, all children | `getActiveChild()` (`lib/data/parent.ts`, cookie `evolvea_child`) |
| plan + sessions | `getActivePlan(child.id)`, `getRecentSessions(child.id)` → `buildWeekOverview()` gives the **daily dose** (`week.today`, max 3) and done-today entries (`week.all.filter(e => e.doneToday)`) |
| subscription | `getSubscription(child.id)` → `accessState()` / `hasAccess()` / `trialDaysLeft()` (`lib/billing.ts`) |
| conversation catalog | `loadConversationCatalog(contentLangFor(locale))` + `getConversationRows()` (slug → exercise id) — new, P2 |
| done states | `getConversationProgress(child.id)` → `Map<slug, {count, lastAt}>` from **all-time** completed sessions of the 20 cv exercise ids — new, P2 |
| age | `childAge(child.birth_year)` = current year (Europe/Bratislava) − birth year. Default filter: the age if 6–12; 6 if the age is under 6; `all` if over 12 or unknown. Override with `?age=6..12|all` (the pill opens a Sheet with `OptionList` → `router.replace`). Not persisted. |

States:
- **No child** (parent not linked yet): `large` "Vitajte", body text, DS-restyled `RedeemInviteForm` (server action `redeemInviteAction`, unchanged).
- **Several children:** a child pill in the header opens a Sheet listing the children → `setActiveChildAction(id)` (unchanged).
- **Trial:** `Note` "Skúšobné obdobie — zostáva N dní" with a text link "Aktivovať" → `/app/checkout`. **Expired/canceled:** `Note` with the same link. The recommended card button becomes "Aktivovať predplatné" (one primary per screen). The player routes still redirect to `/app/checkout` (§2.8).
- **No plan:** the "Od logopéda dnes" section is omitted. **Week's plan done:** the section shows a `Note` "Tento týždeň máte plán splnený." plus a link to Celý plán.
- **Age filter yields nothing:** `EmptyState` `home.empty` with a secondary button "Všetky".
- **Conversation row** (DESIGN §6.6): `lead` = exercise number, `title`, meta `{format short} · {min}–{max} rokov · {time}`. Done → trailing `check`, meta `{format short} · Hotové {date}`. Draft → meta `{format short} · Rozpracované` (optional small client wrapper reading the draft after mount). The row links to `/app/conversation/[slug]`.
- **Dose rows** link to `/app/exercise/[planItemId]`. This works for both legacy and conversation items, because the page dispatches on content type.
- **Retired from old Dnes:** progress ring, streak chip 🔥, week pills, day-done confetti. The week count survives as plain text "N z M tento týždeň" on `/app/plan`.

### 1.3 Exercise detail — `/app/conversation/[slug]` (server; no tab bar)

DESIGN §8.3 exactly. Back link "Cvičenia". Overline "Cvičenie N · {area}", `large` title,
summary sentence (`detail.summary.read|pictures|parent` + question count),
FactStrip (Formát · Vek · Trvanie), "Čo rozvíja" chips, Pomôcky row, `Note`
"Pred začiatkom", collapsible "Výskum za cvičením" (`research` + frameworks).
Show "Naposledy {date}" when the exercise was done before (from `getConversationProgress`).
For de UI only, add a `Note`: "Obsah cvičenia je v slovenčine."
Dock: "Začať" → `/app/play/[slug]`. If there is a local draft for this slug (client
island): "Pokračovať" plus a text link "Začať odznova" → `/app/play/[slug]?restart=1`.
On desktop the dock sits inline (`inlineOnDesktop`).

### 1.4 Celý plán — `/app/plan` (folds in the old Plán)

Kept as a sub-screen and restyled. Header: back "Cvičenia", `large` plan title, foot
"Od {therapist} · {date}".
- `Note` with the therapist's plan note (`plan.note`).
- SectionHeader "Tento týždeň" with "N z M" (`week.doneTotal / week.targetTotal`), no percentage.
- Plan items grouped by domain (`groupEntriesByDomain`). Row meta: "{n}× týždenne · tento týždeň {k}×". Trailing `check` when the target is met. Rows link to `/app/exercise/[planItemId]`. Conversation items show the area name instead of the domain.
- Disclosure "Odporúčaný týždenný rytmus" containing the DS-restyled `buildWeeklyRhythm()` output (seven day rows).
- No plan → `EmptyState` "Logopéd zatiaľ nepripravil plán".

### 1.5 Pokrok — `/app/progress`

DESIGN §8.5 merged with what the old Pokrok had that is still valuable:
1. `large` "Pokrok" + intro ("Prehľad cvičení, ktoré ste spolu urobili. Nejde o body ani o skóre.").
2. Stat strip (DESIGN §6.24): completed sessions (last 90 days) · "N z 20" conversation exercises tried (all-time).
3. "Plán od logopéda" — one row "Tento týždeň: N z M" → `/app/plan` (only if there is a plan).
4. "Na čom pracujeme" — active therapist goals (`getGoals`; title + domain label, **no %**). Omitted when empty.
5. "Oplatí sa zopakovať" — `trickyByExercise(sessions, …, 3)`: up to 3 rows with the missed labels as meta, **no counts**. Each links to its plan item. Omitted when empty.
6. "História" with `TierLegend` aside. `groupSessionsByDay(sessions.slice(0, N))`, paginated with `?history=`. Row: title (localized for conversation), meta "{time} · {area or domain} · {min} min".
   - Conversation rows: trailing `TierBar size="sm"` built from `detail.conversation.counts`.
   - Legacy rows: trailing chevron.
   - Every row opens a `Sheet`: parent note + `SessionDetail` (P6, conversation branch included) + "Zopakovať cvičenie".
7. Privacy line (lock icon). Uses the web wording, never "údaje zostávajú v zariadení".
- **Retired for parents:** domain % cards, sparklines, trend pills, score pills, streak, minutes total. All of them stay in the therapist views.
- Delete-record (new app) is **not** offered: sessions are therapist data.
- Empty state: DESIGN §8.5 empty state with "Vybrať cvičenie" → `/app`.

### 1.6 Správy — `/app/messages`

`large` "Správy", one-line therapist intro (`messagesLead`), therapist row (initial
avatar disc, name, "Odpovedá zvyčajne do 24 h" foot), then `MessageThread` (shared with
therapists; P6 restyles it to DS, same props and actions `sendMessageAction` /
`markThreadReadAction`). System messages (plan assigned) render as centred `foot`
lines. No child → `RedeemInviteForm`.

### 1.7 Profil — `/app/profile` (and `/app/profile/about`)

Groups (DS `Group` + `SettingsRow`; edits open `Sheet`s with DS form fields):
1. **Header:** `large` child first name, `foot` "{age} rokov". If there are several children: row "Prepnúť dieťa" → Sheet (`setActiveChildAction`).
2. **Dieťa:** Meno, Rok narodenia, Avatar (emoji kept as data, picked in a Sheet) → `updateChildAction`.
3. **Logopéd:** name (static row), "Napísať správu" → `/app/messages`.
4. **Predplatné:** status row (trial with N days / active / expired / canceled, price `MONTHLY_PRICE_EUR`) → `/app/checkout`. "Zrušiť predplatné" (action row) → `ConfirmDialog` → `cancelSubscriptionAction`.
5. **Hlasové nahrávky:** consent switch row plus a hint (`setSpeechConsentAction`; the GDPR text from `parent.speechConsent*` keys).
6. **Nastavenia:** Jazyk (sk/en/de; writes the `NEXT_LOCALE` cookie and refreshes), Vzhľad (Podľa systému / Svetlý / Tmavý; writes `localStorage.theme` and sets `data-theme`), Veľkosť textu (inline `TextSizeControl` + Fraunces preview line).
7. **O metóde** → `/app/profile/about`.
8. **Účet:** "Pridať ďalšie dieťa" (Sheet with `RedeemInviteForm`), "Odhlásiť sa" (`signOutAction`), "Vymazať údaje dieťaťa" (`ConfirmDialog` → `deleteChildAction`; the dialog spells out that it cannot be undone).
9. Privacy `Note` (web wording, §2.10) + disclaimer + version.

`/app/profile/about` — **O metóde**, folding the new About and the old Metodika:
intro → "Ako to funguje" (4 numbered steps) → "Tri úrovne odpovede" + "Päť typov
otázok" (ev keys) → "Výskum, na ktorom cvičenia stoja" (5 pillar Disclosures + "Zdroje"
Sheet with 13 references) → "Dôležité vedieť" (principles) → **`#metodika` "Metodika
cvičení od logopéda"** (the old `/app/metodika`: one row per `DOMAIN_METHOD` domain with work +
authors, "Zdroje" Sheet with `METHODOLOGY_SOURCES`) → Súkromie → disclaimer.

### 1.8 Checkout — `/app/checkout`

Same flow and actions (`activateSubscriptionAction`, mock gateway, nothing charged),
restyled: `large` title, price fact strip, benefits as a `Group` of check rows,
the DS-restyled `CheckoutForm` (keeps the visible "testovacia brána" note), one primary button.

---

## 2. Conversation exercise type

### 2.1 Source → web file layout (P2)

| Source (`evolvea_app`) | Web (this repo) |
|---|---|
| `content/exercises.en.json` (`exercises[0..19]`) | `content/exercises/conversation/en/cv-01.json … cv-20.json` |
| `content/sk/ex01.json … ex20.json` | `content/exercises/conversation/sk/cv-01.json … cv-20.json` |
| `content/about.{sk,en}.json` | `content/exercises/conversation/about.{sk,en,de}.json` (de is new; `privacy` rewritten for the web, §2.10) |
| `public/illustrations/exNN-*.svg` (+ `.sk/.en` variants) | `public/illustrations/cv/exNN-*.svg` (filenames kept) |
| `public/illustrations/exNN.json` (alt texts) | resolved at port time into each `pictures[]` |
| — | `content/exercises/conversation/catalog.json` — the 20 DB record shells (seed input) |

Porting is done by a committed script, `scripts/port-conversation-content.mjs --from /Users/stefanec/STU_FIIT/Projects/evolvea_app`
(adapted from `evolvea_app/scripts/build-content.mjs`). It:
- keeps `KEEP` fields + `slug` (`cv-NN`), `n`, `lang`, `stimulusKind`, `pictures`;
- strips `**` and trims;
- checks that `sk` has the same structure as `en` (`shapeOf`);
- computes `stimulusKind`: `pictures` when a manifest exists, `parent` for exercises 4, 5 and 11, otherwise `read`;
- resolves `pictures[]` per language with `src = "/illustrations/cv/<file>"` and the alt text in that language;
- writes `catalog.json`.

The script is idempotent and re-runnable for future content syncs. `slovakNote` is empty
in all 20 sk files and is dropped (KEEP list).

Bundle file shape (identical to the SPA's `Exercise`, plus slug/lang/n):

```jsonc
{ "slug": "cv-06", "n": 6, "lang": "sk", "area": "stories",
  "title": "Stratený balón", "format": "Obrázkový príbeh", "ageMin": 6, "ageMax": 8, "time": "10–15 min",
  "frameworks": ["…"], "skills": ["…"], "materials": "Žiadne",
  "setup": "…", "stimulusLabel": "Popis obrázkov", "stimulus": "Obrázok 1: …",
  "questions": [{ "type": "recall", "text": "…", "purpose": "…",
                  "answers": [{ "tier": "strong", "quote": "…", "why": "…", "next": "…" } /* ×6, 2 per tier */] }],
  "wrapup": "…", "research": "…",
  "stimulusKind": "pictures",
  "pictures": [{ "src": "/illustrations/cv/ex06-1.svg", "alt": "Dievčatko stojí v parku…" }] }
```

### 2.2 The 20 exercises → DB rows (catalog)

The `domain` is derived from the area. `difficulty` comes from `ageMin` (6 → 1, 7–8 → 2, ≥ 9 → 3).
`duration_minutes` = ceil(midpoint of `time`): "5–10" → 8, "8–12" → 10, "10–15" → 13, "15–20" → 18.
`modality = 'guided'`. `title`, `summary` and `parent_guide` are Slovak (DB text is SK like the other 73):
- `summary` = `"{format}. Rozvíja: {skills[0..3] joined}."` (≤ 600);
- `parent_guide` = `"Pomôcky: {materials}. "` + sk `detail.beforeStartBody`.

| slug | sk title | area → domain | ages | Q | stimulus | diff | min |
|---|---|---|---|---|---|---|---|
| cv-01 | Mačiatko na strome | stories → narrative | 6–8 | 8 | read | 1 | 13 |
| cv-02 | Záhada zmiznutých keksíkov | logic → vocabulary | 8–10 | 6 | read | 2 | 18 |
| cv-03 | Nové dievča v škole | feelings → guided | 7–9 | 6 | read | 2 | 13 |
| cv-04 | Slovná hra: rýmy a slabiky | sounds → phonemic_awareness | 6–7 | 7 | parent | 1 | 10 |
| cv-05 | Nakoľko si si istý? Spoločné zamyslenie | thinking → guided | 8–12 | 7 | parent | 2 | 8 |
| cv-06 | Stratený balón | stories → narrative | 6–8 | 6 | pictures (5) | 1 | 13 |
| cv-07 | Pokazený bicykel | stories → narrative | 7–9 | 8 | read | 2 | 13 |
| cv-08 | Čí je dáždnik? | logic → vocabulary | 8–10 | 6 | read | 2 | 18 |
| cv-09 | Záhada v záhrade | stories → narrative | 7–9 | 7 | pictures (1) | 2 | 13 |
| cv-10 | Problém so spravodlivým delením | feelings → guided | 8–10 | 6 | read | 2 | 13 |
| cv-11 | Hláskoví detektívi: prvá a posledná hláska | sounds → phonemic_awareness | 6–7 | 8 | parent | 1 | 10 |
| cv-12 | Dve kamarátky, ktoré sa nezhodli | feelings → guided | 9–11 | 6 | read | 3 | 13 |
| cv-13 | Sušienky, ktoré sa nepodarili | logic → vocabulary | 7–9 | 7 | pictures (6, sk/en) | 2 | 13 |
| cv-14 | Hádanka o počasí | logic → vocabulary | 8–10 | 7 | read | 2 | 13 |
| cv-15 | Čo sem nepatrí? | logic → vocabulary | 6–8 | 8 | pictures (6) | 1 | 10 |
| cv-16 | Časová schránka | stories → narrative | 9–12 | 6 | read | 3 | 13 |
| cv-17 | Rozbitý hrnček | feelings → guided | 9–11 | 6 | read | 3 | 13 |
| cv-18 | Stavitelia slov | sounds → phonemic_awareness | 7–9 | 8 | pictures (6, sk/en) | 2 | 10 |
| cv-19 | Mapa k pokladu | logic → vocabulary | 8–10 | 6 | pictures (1, sk/en) | 2 | 13 |
| cv-20 | Naplánuj, urob, zhodnoť: môj malý projekt | thinking → guided | 10–12 | 6 | read | 3 | 18 |

Mapping rationale: the `exercise_domain` enum cannot be extended without a migration
(D2). `narrative` and `guided` are already the qualitative domains (`QUALITATIVE_DOMAINS`);
`vocabulary` is "slovná zásoba a **porozumenie**". The real area always travels in
`content.area`, and every parent-facing grouping uses the area, not the domain.

### 2.3 DB content descriptor (`exercises.content`)

```jsonc
{ "type": "conversation", "slug": "cv-06", "area": "stories",
  "stimulusKind": "pictures", "questionCount": 6, "pictureCount": 5 }
```

### 2.4 TypeScript (P2 — `lib/conversation/types.ts`; contract for P3/P5/P6)

```ts
export type Tier = "strong" | "partial" | "needs";
export const TIERS: readonly Tier[] = ["strong", "partial", "needs"];
export type QType = "completion" | "recall" | "open" | "wh" | "distancing";
export type Area = "stories" | "logic" | "sounds" | "feelings" | "thinking";
export const AREAS: readonly Area[] = ["stories", "logic", "sounds", "feelings", "thinking"];
export type ContentLang = "sk" | "en";
export type StimulusKind = "pictures" | "read" | "parent";

export interface ModelAnswer { tier: Tier; quote: string; why: string; next: string }
export interface ConversationQuestion { type: QType; text: string; purpose: string; answers: ModelAnswer[] }
export interface ConversationPicture { src: string; alt: string }
export interface ConversationExercise {
  slug: string; n: number; lang: ContentLang; area: Area;
  title: string; format: string; ageMin: number; ageMax: number; time: string;
  frameworks: string[]; skills: string[]; materials: string;
  setup: string; stimulusLabel: string; stimulus: string;
  questions: ConversationQuestion[]; wrapup: string; research: string;
  stimulusKind: StimulusKind; pictures?: ConversationPicture[];
}
export interface ConversationContent {            // DB descriptor, member of ExerciseContent
  type: "conversation"; slug: string; area: Area; stimulusKind: StimulusKind;
  questionCount: number; pictureCount: number;
}
export interface ConversationAnswerRecord { i: number; type: QType; q: string; tier: Tier | null; ex?: 0 | 1; quote?: string }
export interface ConversationDetail {
  v: 1; slug: string; lang: ContentLang; area: Area;
  counts: { strong: number; partial: number; needs: number; skipped: number };
  answers: ConversationAnswerRecord[];
}
export interface ConversationAbout { intro: string; howItWorks: {title: string; body: string}[];
  pillars: {title: string; body: string; refs: number[]}[]; principles: string[];
  references: string[]; privacy: string; disclaimer: string }
```

Other modules (all P2):
- **`lib/conversation/content.ts`** (server):
  - `contentLangFor(locale): ContentLang` (D6);
  - `loadConversation(slug, lang)` — validates `^cv-\d{2}$`, then ``await import(`@/content/exercises/conversation/${lang}/${slug}.json`)`` (bundled, safe for Vercel tracing);
  - `loadConversationCatalog(lang)` — 20 entries sorted by `n`, wrapped in React `cache`;
  - `loadConversationAbout(locale)`.
- **`lib/conversation/session.ts`** (pure, isomorphic, unit-tested): `countTiers()`, `examplesOf(q, tier)`, `buildConversationDetail(ex, answers, examples)`, `parseConversationDetail(json): ConversationDetail | null`, `isConversationContent(json)`.
- **`lib/conversation/age.ts`**: `childAge(birthYear, now?)`, `defaultAgeFilter(age)`, `fitsAge(ex, filter)`, `recommendedNext(catalog, filter, doneSlugs)`.
- **`lib/conversation/draft.ts`** (`"use client"`): a `localStorage` store keyed `evolvea.cv.v1.<childId>` holding one draft `{ slug, startedAt, step, answers, examples }`. `useConversationDraft(scope)` uses `useSyncExternalStore` with a **`null` server snapshot**. `draftActions(scope)` provides `start / setStep / answer / setExample / discard`. Scope `"preview"` keeps the draft in memory only.
- **`lib/data/conversation.ts`** (server): `getConversationRows(): Map<slug, {id, is_active}>` (`exercises` where `slug like 'cv-%'`), `getConversationProgress(childId): Map<slug, {count, lastAt}>`.
- **`lib/conversation/actions.ts`** (`"use server"`): `completeConversationSessionAction` (§2.6).

`lib/exercises/types.ts` (P2):
- add `ConversationContent` to the `ExerciseContent` union;
- add a `case "conversation"` to `parseExerciseContent` that validates the descriptor;
- `contentItemCount` → `questionCount` (TypeScript otherwise errors on the non-exhaustive switch);
- `modalityForContent("conversation") → "guided"`.

Use **relative or `import type`** imports from `lib/exercises/types.ts` into `lib/conversation/types.ts`, because `npm test` runs `tsx` on these files.

### 2.5 Validator, seed, tests (P2)

- **`scripts/validate-exercises.mjs`.** The top-level scan already ignores the `conversation/` subdirectory (`readdirSync(DIR).filter(f => f.endsWith(".json"))`), so the 73 stay as they are. Add a second pass, `checkConversation()`:
  - `catalog.json`: 20 records; slug `^cv-\d{2}$` (exempt from the domain-prefix rule); domain equals the area mapping; `modality: guided`; `content.type: conversation`; descriptor fields match the bundle; age, difficulty and duration within DB checks; title ≤ 200; summary ≤ 600.
  - Bundles: sk/en files exist for every slug and share the same structure; 6–8 questions; each question has 6 answers, exactly 2 per tier; types are in `QType`; no empty `quote/why/next/text/purpose`; `stimulusKind` is consistent; every `pictures[].src` exists under `public/`; alt texts are non-empty.
  - Add `conversation` to `TYPES` and to `modalityFor` (→ `guided`).
- **`scripts/build-seed-sql.mjs`**: also emits **`supabase/seed/conversation.sql`** (only the 20 cv rows, same `ON CONFLICT (slug) DO UPDATE` shape). `supabase/seed/exercises.sql` keeps only the 73, so applying the new rows never rewrites the old library.
- **`content/exercises/SPEC.md`**: add a "conversation" section (where the files live, the port script, field rules).
- **`tests/conversation.test.ts`**: `parseExerciseContent` of the descriptor; `buildConversationDetail`/`parseConversationDetail` round trip; counts including skipped; `contentLangFor`; `childAge`/`defaultAgeFilter`; detail size for the largest exercise < 10 KB. Add one case to `tests/exercises.test.ts` (P2 owns that file).

### 2.6 Recording a session (P2 action, P3 caller)

`completeConversationSessionAction(input)`:

```ts
input: { childId: string; slug: string; startedAt: string;
         answers: (Tier | null)[]; examples: Record<number, 0 | 1>;
         parentNote?: string; planItemId?: string | null }
→ Promise<{ ok: true } | { ok: false; error: "access" | "invalid" | "unknown" }>
```

Server steps:
1. Validate the slug.
2. Look up the exercise row by slug (must be `content.type === "conversation"`).
3. Load the bundle in `contentLangFor(getLocale())`.
4. Check `answers.length === questions.length` and that every tier is valid.
5. `hasAccess(getSubscription(childId))`, otherwise return `access`. **RLS does not enforce subscriptions.**
6. Resolve `plan_item_id` server-side: the client hint is accepted only if it belongs to the child's active plan with this `exercise_id`; otherwise use the active plan item for this exercise, if any. `support_level` comes from that item, or `3`.
7. Insert into `sessions`. The `detail` snapshot is built **server-side from the bundle**, so a client cannot inject question text:

| column | value |
|---|---|
| `child_id`, `exercise_id`, `plan_item_id`, `support_level` | as above |
| `started_at` | client `startedAt` (clamped to ≤ now, ≥ now − 4 h) |
| `completed_at` | now |
| `duration_seconds` | server-computed like `completeSessionAction` (0 … 4 h) |
| `score_correct`, `score_total` | **`null`, `null`** (D4) |
| `hints_used` | `0` |
| `parent_note` | trimmed, ≤ 2000, or null |
| `detail` | `{ "conversation": ConversationDetail }` |

```jsonc
{ "conversation": { "v": 1, "slug": "cv-06", "lang": "sk", "area": "stories",
  "counts": { "strong": 3, "partial": 2, "needs": 1, "skipped": 0 },
  "answers": [ { "i": 0, "type": "recall", "q": "Čo robilo dievčatko…", "tier": "strong", "ex": 1, "quote": "…" },
               { "i": 5, "type": "distancing", "q": "…", "tier": null } ] } }
```

`ex`/`quote` are present only when the parent actively picked an example ("Ktorej
odpovedi sa podobala?"). A clinically useful snapshot is still < 6 KB (the legacy cap is 40 000 chars).
8. `revalidatePath("/", "layout")`.

The preview mode never calls the action.

### 2.7 RLS and schema check (verified, no migration)

- `sessions_insert … with check (public.is_parent_of(child_id))`: a parent can insert for their own child; therapists cannot insert (so preview must not save).
- `sessions.exercise_id` FK → `exercises`. FK checks bypass RLS, but **the 20 rows must exist** (gate G1).
- `exercises_select`: `is_active and (is_builtin or can_access_exercise(id)) or created_by = auth.uid()`. Built-in active cv rows are readable by every signed-in parent **without a plan**, so free play works.
- `plan_items_insert/update` allow built-in active exercises, so therapists can assign cv rows.
- Checks: `age_min/max 3..15` ✓, `duration 1..60` ✓, `difficulty 1..3` ✓, `modality 'guided'` ✓, `domain` enum ✓.

### 2.8 Gating

Page level: `requireRole("parent")` → active child → `hasAccess(sub)`, otherwise `redirect("/app/checkout")`
(same as `app/(player)/app/exercise/[planItemId]/page.tsx`). Action level: step 5 above.
**Pre-existing gap:** the legacy `completeSessionAction` has no server-side access check.
P5 (owner of `lib/parent/actions.ts`) adds the same `hasAccess` guard.

### 2.9 How therapists see it (P6)

- **Library** (`LibraryBrowser`, `getLibrary` unchanged): a separate group "Rozhovory rodič–dieťa (20)" above the domain groups, recognised by `content.type === "conversation"` mapped into a new `LibraryRow.kind`. Cards show a "Rozhovor" `Tag`, the area name, ages, minutes and question count. "Náhľad" → `/therapist/preview/[id]` (dispatches to the conversation player, P3). **Duplicate is hidden** for conversation rows (`ExerciseForm` cannot edit them).
- **Plan builder** (`PlanBuilder`, `CategoryFilter`): conversation items show the badge; the **support-level control is hidden** and fixed at 3 (the player does not vary by level). Weekly load includes `duration_minutes`.
- **Family detail** history: conversation rows show `TierBar size="sm"` instead of the score pill. Expanding a row renders `SessionDetail`, whose new conversation branch (`ConversationSessionDetail`) lists every question with its type tag, the question text, tier glyph + label (or "Bez záznamu"), and the picked example quote. `hasSessionDetail()` returns true for `detail.conversation`.
- **Report** (`/therapist/families/[id]/report`, print): a new section "Rozhovory rodič–dieťa" for the period containing:
  - the number of conversation sessions and exercises;
  - a tier total bar plus counts;
  - per-exercise rows (date, title, tier bar);
  - "Otázky, pri ktorých dieťa potrebovalo oporu" (up to 8 question texts with exercise titles).
  `domainStats` and `trickyItems` stay correct thanks to D4.
- **Triage / goals:** unchanged. Conversation sessions count as activity (sessions, last active) and never affect percentages.

### 2.10 Strings, about content and locales

- UI strings: `messages/ev/*` (ported from `ui.{sk,en}.json` + new de, P1) and `messages/evPlayer/*` (P3).
- **Never port strings that claim device-only storage:** `privacy.*`, `onboarding.1.trust.privacy`, `settings.reset*`, `progress.delete*`, `install.*`, `toast.offlineReady`, `toast.update*`, `onboarding.*`.
- Web privacy text (P2 writes it into `about.*.json`, based on AKO-TO-FUNGUJE "Súkromie"): only first name, birth year and avatar of the child; data stored in the EU (Supabase); visible to the parent and the linked therapist only; delete all child data in Profil; no voice recording without explicit consent.
- **de**: UI chrome (`ev`, `evPlayer`, …) and `about.de.json` are translated. Exercise content falls back to sk (D6). The player and detail wrap spoken content in `lang={exercise.lang}` when it differs from the UI locale.

---

## 3. Player

### 3.1 Conversation player (P3, `"use client"`)

Port `evolvea_app/src/screens/Player.tsx`, `components/player/{Question,Pictures,text}.tsx`
→ `components/conversation/{ConversationPlayer,QuestionStep,Pictures,RichText}.tsx`;
port `styles/screens/player.css` → `styles/ds/screens/conversation-player.css` with every `player-` class renamed to `cvp-`.
The behaviour of DESIGN §8.4 / §6.14–6.23 stays as is: steps intro → stimulus → questions (before/after
choice, tier switch, "Povedzte" callout, example radios, all-answers Sheet) → wrap-up
summary; keys 1/2/3, Enter, Esc, ←; focus to the step heading on every step change; `aria-live` announcements;
picture carousel + full-bleed viewer + description Disclosure; question thumbnail.

```ts
// components/conversation/ConversationPlayer.tsx
export default function ConversationPlayer(props: {
  exercise: ConversationExercise;      // already localized (server-loaded)
  mode: "live" | "preview";
  childId?: string;                    // live only
  planItemId?: string | null;          // hint; server re-validates
  closeHref: string;                   // "/app" | "/therapist/library"
  hasTherapist: boolean;               // shows the optional parent note on wrap-up
}): JSX.Element
```

Replacements:

| SPA | Web |
|---|---|
| `useStore`/`actions` (localStorage app state) | `useConversationDraft(childId ?? "preview")` + `draftActions` (P2) |
| `useI18n().t/tn` | `useTranslations("ev")` / `useTranslations("evPlayer")`; plurals are ICU (`{n, plural, one {...} few {...} other {...}}`) |
| hash `navigate/href` | `next/link`, `useRouter().replace` |
| `keepAwake` (Capacitor) | Screen Wake Lock API only (`navigator.wakeLock`), re-acquired on `visibilitychange` |
| history guard (`pushState`) | **removed** (D12) |
| `?step=&tier=&answers=&sheet=&dialog=` review helpers | kept, but only when `mode === "preview"` or `NODE_ENV !== "production"` (used for screenshots) |
| `<img>` | `next/image` with `unoptimized` (SVG), or keep `<img>`; this is only a lint warning |
| `SHORT` tier labels hard-coded sk/en in `Question.tsx` | `ev` keys `tier.*.short` (with de) |
| `Date.now()` during render (summary minutes) | computed in the step-change handler and kept in state |

Lint errors that the web's `eslint-config-next` / `react-hooks@7` reports on the SPA code
(verified by running the web config against `evolvea_app/src`). These must be fixed in the port:
- `Player.tsx`: `react-hooks/refs` (lines 74–75 `lastSession.current` in render; 246 `keys.current =`; 276 `backRef.current =`; 443), `react-hooks/set-state-in-effect` (102, 236), `react-hooks/purity` (338).
- `useModal.ts`: `set-state-in-effect` (12, 23), `refs` (71).
- `Toasts.tsx`: `refs` (65).
- `Progress.tsx`: `purity` (35; P5).

Typical fixes: derive values instead of mirroring them into refs; move ref writes into `useEffect`/`useLayoutEffect`; use `useEffectEvent` for keyboard handlers; use a `useReducer` for presence.

Wrap-up additions for the web:
- Optional Disclosure "Poznámka pre logopéda (nepovinné)" with a DS textarea (live mode and `hasTherapist`).
- "Hotovo" calls `completeConversationSessionAction`. On `ok`: discard the draft, `showToast(t("summary.saved"))`, then `router.replace(closeHref)`. The toast store is a module singleton, and the parent layout's `<Toasts/>` shows it after navigation.
- On error: an inline `foot` error above the dock and a retry; the draft is kept.
- On `access`: `router.replace("/app/checkout")`.

Exit dialog: "Pokračovať v cvičení" (primary) / "Ukončiť" (keeps the draft) /
"Zahodiť rozpracované". Starting a different exercise while a draft exists shows the
existing conflict dialog ("Máte rozpracované iné cvičenie").

Routes (P3 owns all of `app/(player)/app/**` and `app/(player)/therapist/**`):
- `app/(player)/app/play/[slug]/page.tsx`:
  - `requireRole("parent")`, active child, gate (§2.8);
  - `getConversationRows()` resolves the id; a missing row returns `notFound()`;
  - `loadConversation(slug, contentLangFor(locale))`;
  - `?restart=1` passes `restart` to the player, which discards the draft for this slug.
- `app/(player)/app/exercise/[planItemId]/page.tsx`: after the current loading, **dispatch** — if `content.type === "conversation"`, render `ConversationPlayer` with `planItemId`; otherwise keep the current `ExercisePlayer` path, props unchanged. Restyle the "broken content" fallback with DS.
- `app/(player)/therapist/preview/[exerciseId]/page.tsx`: same dispatch with `mode="preview"`, `closeHref="/therapist/library"`, and the therapist's locale.

### 3.2 Legacy player chrome (P4) — `components/player/ExercisePlayer.tsx`

Keep the props, phases (`intro → strategy → play → selfEval → done → saved`), metacognition
data (`detail.metacognition`), scoring and `completeSessionAction` payload **unchanged**.
The 13 task components (`ChoiceTask … SceneDirectionsTask`) and `shared.ts` stay **unchanged**.
They keep their `app.css` classes, and their colours already match because the legacy and DS palettes are identical (§4.4).

| Phase | New chrome |
|---|---|
| top bar (all phases) | DS `PlayerTopBar` (close icon, step name "Úloha 3 z 8" / "Môj plán" / "Ohliadnutie", 3px progress line); `aside={null}` (no text-size control; the tasks are not Fraunces reading) |
| intro | over "Cvičenie od logopéda", `large` title, `FactStrip` (Oblasť · Trvanie · Náročnosť as "1 z 3"), `Note` with support level label + hint, Disclosure "Sprievodca pre rodiča" (open at level 3), Disclosure "Metodický základ" (`DOMAIN_METHOD`; link to `/app/profile/about#metodika` in live mode), dock "Začať". Remove `DomainTile`, ★ and 📚/🧭 emoji. |
| strategy / selfEval | Child-facing choices stay, including the emoji `Glyph`s (task content). Restyle them as DS stacked choice buttons (min-height 68, radius 16, `--surface`, hairline). Keep the 550 ms auto-advance (behaviour unchanged). |
| play | "Môj plán: …" as a DS `Tag` under the top bar; the guide panel becomes a `Disclosure`. |
| quit | DS `ConfirmDialog` (primary "Pokračovať v cvičení", confirm "Ukončiť") replaces `.pl-modal`. |
| done / saved | Remove `BURST`, `done-check`, the streak line and the percentage. Calm summary: `large` "Hotovo", `foot` facts "8 úloh · 2 pomôcky" (no x/y, D5), anchor sentence as a `t-say` Fraunces line, DS textarea "Poznámka pre logopéda", primary "Uložiť a poslať", inline save error. After saving: primary "Ďalej: {title}" (chain kept) + text link "Späť na cvičenia"; day-done shows a calm sentence without a streak. |

CSS goes in `styles/ds/screens/legacy-player.css` (new); `app.css` is not edited. New strings go in `messages/evLegacy/*`.

---

## 4. Design system port

### 4.1 Paths

| SPA | Web | Owner |
|---|---|---|
| `src/styles/tokens.css` | `styles/ds/tokens.css` | P1 |
| `src/styles/base.css` | `styles/ds/base.css` | P1 |
| `src/styles/components.css` | `styles/ds/components.css` | P1 |
| — | `styles/ds/index.css` (imports the three + `legacy-bridge.css`) | P1 |
| `src/styles/screens/player.css` | `styles/ds/screens/conversation-player.css` | P3 |
| `screens/home.css, detail.css, progress.css, about.css` | `styles/ds/screens/{home,detail,progress,about,profile,plan,messages,checkout}.css` | P5 |
| `screens/onboarding.css` | not ported (no onboarding on the web; the age grid is not needed) | — |
| `src/components/*.tsx` | `components/ds/*.tsx` + `components/ds/index.ts` | P1 |
| `src/components/player/*` | `components/conversation/*` | P3 |
| `src/components/InstallHint.tsx` | not ported (PWA-only) | — |

Components ported 1:1 (APIs per `evolvea_app/docs/COMPONENTS.md`): Icon, Button,
IconButton, BottomDock, Group, Row, GroupItem, SectionHeader, Chip, ChipList, Tag, FactStrip,
Note, Disclosure, Sheet, ConfirmDialog, Toasts/showToast/dismissToast, TierGlyph, TierBar, TierCounts,
TierLegend, countTiers (re-exported from `lib/conversation/session.ts`), EmptyState, NumberedStep, SettingsRow,
OptionList, TextSizeControl, PlayerTopBar, usePresence, useModal, isModalOpen, TabShell.

Additions by P1:
- **`DsRoot`** (server): the `.ev` root, fonts, text-scale cookie and portal node.
- **`AppNav`**: the TabShell port with `next/link` + `usePathname`. It supports N tabs (4 for parents, 4 for therapists), `badge`, an `aside` slot (rail footer / header actions) and `width: "column" | "wide"` (wide = max 1120 for therapists).
- **Form primitives** (`TextField`, `TextArea`, `Checkbox`, `Switch`, `FieldError`; DESIGN `--control` outline, radius 14, height 52, focus ring) for auth, profile, messages and checkout.
- **`Skeleton`**: static placeholder blocks with no shimmer (DESIGN rule 4).
- **`ThemeSetting`** and **`LanguageSetting`** (OptionList-in-Sheet rows for Profil).
- **`PlayerTopBar`**: optional `aside` and `closeLabel`.
- **Icons:** `chat`, `user`, `users`, `library`, `mail`, `handshake`, `calendar`, `play`, `logout`, `plus`, `edit` in the DS style (24 grid, stroke 1.75).
- **`dsViewport`**: `themeColor` light `#f4f2ec` / dark `#0c1322` via media queries. Layouts export `viewport = dsViewport`; the root layout's value stays for the landing.

Components that use only `useTranslations` stay server-compatible. Components with state/effects/context
(`Group` uses context; `Disclosure`, `Sheet`, `ConfirmDialog`, `Toasts`, `TextSizeControl`,
`OptionList`, `AppNav`) start with `"use client"`. All `createPortal(…, document.body)` calls
target `#ev-portal`, which lives inside `.ev`, so scoped CSS applies.

### 4.2 Layering and scoping

- **Untouched and still global:** `app/globals.css`, imported by `app/layout.tsx`. It defines `:root` landing vars, `*{margin:0;padding:0}`, `body{font-size:17px}`, `h1,h2,h3{…}`, `.btn` (pill), `.brand`, `.lang-switch`, `.theme-toggle` and the dark landing vars.
- **Legacy app CSS:** `styles/app.css` (5 677 lines, frozen until P8), imported today by `AppShell`, the `(player)` and `(auth)` layouts and `StateView`. It is still needed by the 13 task components, the therapist screens until P6 converts them, and SessionDetail/MessageThread until P6 converts them.
- **DS:** `styles/ds/index.css`, imported once by `components/ds/DsRoot.tsx`. Every layout that renders `DsRoot` gets it.
  - All base and component rules are wrapped in **`:where(.ev) { … }`** (native CSS nesting, lowered by Lightning CSS if needed).
  - Element resets therefore keep specificity (0,0,1): they beat `globals.css` element rules by source order and lose to legacy class rules (so legacy screens inside `.ev` don't break).
  - DS classes keep their original relative specificity.
  - Rules written for `html`/`body`/`#root` move onto `.ev` itself.
  - Page background for overscroll: `body:has(.ev){background:#f4f2ec}` + `[data-theme="dark"] body:has(.ev){background:#0c1322}`.
  - Tokens live on `.ev`; dark tokens on `[data-theme="dark"] .ev`; the no-JS fallback is `@media (prefers-color-scheme: dark){ :root:not([data-theme]) .ev {…} }`.
  - Because nothing in the DS targets `:root`, `html` or `body` directly, client navigation back to the landing cannot restyle it (it has no `.ev`).
- **Screen CSS** (per package) is also nested in `:where(.ev)` and imported by the page or component that uses it.
- **Legacy-in-DS overrides** (P4, P6) are written as `:where(.ev) .legacy-class {…}` in the package's own file and never edit `app.css`.
- Import order within a layout: `app.css` (where still needed) then `DsRoot`. Correctness must not depend on order, because App Router CSS chunk order across segments is not guaranteed.

`DsRoot` markup:

```tsx
<div className={`ev ${inter.variable} ${fraunces.variable}`} style={{ "--text-scale": scale } as CSSProperties}>
  {children}
  <div id="ev-portal" />
</div>
```

`scale` is read from the cookie `ev_text_scale` (0.9 | 1 | 1.15 | 1.3). `TextSizeControl` writes the cookie and
sets the property on `.ev` immediately, so there is no hydration flash.

### 4.3 Class collisions (computed: DS 349 classes vs legacy 633)

| DS class | Collides with | Port as |
|---|---|---|
| `btn`, `btn--*` | globals `.btn` (pill), app `.btn` | `ds-btn`, `ds-btn--*` |
| `icon-btn`, `icon-btn--round` | app `.icon-btn` | `ds-icon-btn…` |
| `chip` | app `.chip`, `button.chip` | `ds-chip` |
| `num` | app `.num` | `ds-num` |
| `sr-only` | app `.sr-only` | use DS `.visually-hidden` |
| `is-active` (`.shell-tab.is-active`) | globals `.lang-opt.is-active` | `.shell-tab[aria-current="page"]` |
| `player-wrap` + all `player-*` | app `.player-wrap` (old player root) | `cvp-*` |

CSS variable collisions: `--ease` and `--shadow-card` are on `:root` in globals/app.
DS defines them on `.ev`, so the DS values win inside `.ev` by inheritance and the landing is unaffected.
P1 adds `scripts/check-css-collisions.mjs`, which fails if any class defined under `styles/ds/**` is also
defined in `app/globals.css`, `styles/app.css` or `styles/report.css`.

### 4.4 Tokens vs the legacy palette

The SPA palette was derived from the old brand, and the values are identical:

| DS token | Legacy var | Light | Dark |
|---|---|---|---|
| `--bg` | `--cream` | `#f4f2ec` | `#0c1322` |
| `--surface` | `--cream-hi` | `#fbfaf6` | `#151d30` |
| `--text` | `--ink` | `#161f33` | `#e7ecf6` |
| `--soft` | `--ink-soft` | `#5a6475` | `#97a4bc` |
| `--line` | `--ink-line` | `#e2ddd2` | `#293450` |
| `--accent` | `--accent-ink` | `#23649f` | — |

The legacy screens therefore already look consistent in colour. The restyle is about
typography, radii, elevation, one accent, and no gradients/emoji in the chrome.
`styles/ds/legacy-bridge.css` (P1) only maps font vars inside `.ev`
(`--font-display: var(--font-read)`, body font → `var(--font-ui)`) and `--accent-ink: var(--accent)`, so dark-mode links use the sky accent.

### 4.5 Dark mode

The existing pre-paint script in `app/layout.tsx` always sets `data-theme` to `light|dark`
(it resolves "system" through `matchMedia`) and is kept as is. DS tokens key off `[data-theme="dark"] .ev`.
- `ThemeToggle` (binary) stays for the landing, auth and therapist header.
- Parent Profil uses `ThemeSetting` (system/light/dark). It writes `localStorage.theme` (`"system"` is stored as `"system"`; the script treats any non-light/dark value as system) and sets the attribute.
- Illustrations keep their light ground in dark mode (DESIGN §6.22).

### 4.6 Fonts

The root layout loads static Inter (400–800) and static Fraunces (400–700 + italic) for the landing.
**Do not change it.** P1 adds `app/fonts.ts`:

```ts
export const inter = Inter({ subsets: ["latin", "latin-ext"], display: "swap", variable: "--ev-font-ui" });        // variable wght (needs 650)
export const fraunces = Fraunces({ subsets: ["latin", "latin-ext"], display: "swap", axes: ["opsz"], variable: "--ev-font-read" }); // wght+opsz
```

Tokens: `--font-ui: var(--ev-font-ui), Inter, system-ui, …`, `--font-read: var(--ev-font-read), Fraunces, Georgia, serif`.
`DsRoot` applies both `.variable` classes. Accepted cost: app pages also preload the root static faces.
A later unification is a separate task that needs landing approval.

### 4.7 i18n (next-intl)

- **`i18n/request.ts`** (P1) merges `messages/<locale>.json` with every `messages/<ns>/<locale>.json` as `{ ...base, [ns]: file }`. It also adds `timeZone: "Europe/Bratislava"` (currently missing, which risks client/server date-format mismatches).
- **`scripts/check-messages.mjs`** (P1) checks sk→en/de parity and ICU placeholders for the base file **and each namespace directory**. It also fails when a namespace name equals a base top-level key.

| Namespace dir | Owner | Content |
|---|---|---|
| `messages/ev/` | P1 | Port of `evolvea_app/content/ui.{sk,en}.json` (307 keys) + de, minus the device-only keys (§2.10), plus DS component strings |
| `messages/evPlayer/` | P3 | Conversation player additions (parent note, save error, conflict/exit tweaks, preview banner) |
| `messages/evLegacy/` | P4 | Legacy player chrome |
| `messages/evParent/` | P5 | Parent screens (dose section, plan, profile groups, about/metodika, home states) |
| `messages/evTherapist/` | P6 | Conversation in library/builder/detail/report + restyle copy |
| `messages/evAuth/` | P7 | Auth/state screen copy changes |

Port rules for `ev`:
1. Flat dotted keys become nested objects.
2. These 11 keys are both a leaf and a parent, so the leaf is renamed `<key>Label`: `about.settings`, `about.tiers`, `home.agePill`, `home.filter.age`, `progress.delete`, `settings.childAge`, `settings.language`, `settings.reset`, `settings.textSize`, `settings.theme`, `toast.update`.
3. `count.{questions,exercises,years,answers,sessions}.{one,few,many}` become a single ICU leaf, e.g. `"{n, plural, one {# otázka} few {# otázky} other {# otázok}}"` (en: one/other; de: one/other).
4. Add `tier.{strong,partial,needs}.short` (from `Question.tsx` `SHORT`).
5. Write de by hand, with the PRODUCT.md terminology table as the glossary (e.g. Starke Antwort / Teilweise / Braucht Unterstützung; "Sagen Sie" for Povedzte).

The base `messages/*.json` stays frozen. Unused old keys are pruned in P8.

---

## 5. Therapist portal and auth restyle (behaviour unchanged)

**Therapist (P6).**
- `app/(therapist)/layout.tsx` → `DsRoot` + `AppNav` (`width="wide"`). Tabs: Rodiny, Knižnica, Pozvánky, Provízie. The rail footer / tablet header `aside` holds the user name, `LanguageSwitcher`, `ThemeToggle` and sign-out. The old `AppShell/AppSidebar/AppTabs` are retired once unused.
- Every therapist page and component: `page-h` → `.t-large`; cards → `Group`/`Note`; buttons → DS `Button`; chips → `Tag`/`Chip`; inputs → DS form primitives; `details.section-fold` → `Disclosure`; modals → `ConfirmDialog`/`Sheet`.
- Remove emoji and gradient chrome. `DomainTile` emoji tiles become a neutral domain label; triage states become text + neutral dot, with no red (DESIGN rule 5). Score pills and sparklines **stay** (clinical data), recoloured with tokens: good `--strong-ink`, mid `--partial-ink`, low `--needs-ink`.
- Keep every server action, query, URL and print layout. `styles/report.css` (print) moves to DS fonts/tokens but keeps the A4 layout.
- Plus the conversation integration in §2.9. `MessageThread` and `SessionDetail` are shared with parents and must look right in both areas.

**Auth + state screens (P7).**
- `app/(auth)/layout.tsx`: calm DS frame. Wordmark (Fraunces, `--accent`) and a short intro instead of the gradient brand panel. On desktop a two-column layout with a `--surface` left panel and no imagery. `LanguageSwitcher` and `ThemeToggle` stay (landing components, unchanged).
- Login, register (role choice + invite hint), forgot/reset password and resend: DS `TextField`/`Button`/`FieldError`/`Note`. Same server actions (`lib/auth/actions.ts`, `lib/auth/reset-actions.ts`) and field ids (`#email`, `#password` are used by the e2e scripts).
- `components/StateView.tsx`, `app/error.tsx`, `app/not-found.tsx`, `app/global-error.tsx`: the DS `EmptyState` look inside `DsRoot` (no emoji badge). `global-error` keeps its own `<html><body>`.

---

## 6. Work breakdown

### 6.1 Waves and gates

```
Wave 0 (parallel):  P1 Foundation ──┐      P2 Conversation content+data ──┐
                                    │                                      │
Gate G1: owner approves + lead applies supabase/seed/conversation.sql (§7 R2)
Gate G2: P1 and P2 merged into novy-dizajn
Wave 1 (parallel):  P3 Conversation player · P4 Legacy player chrome · P5 Parent area ·
                    P6 Therapist portal + shared review UI · P7 Auth + state screens
Gate G3: all Wave-1 packages merged (any order; ownership guarantees no conflicts)
Wave 2:             P8 Integration, cleanup, e2e, docs
```

Workflow for every package:
- Work in its own git worktree, branched from `novy-dizajn` after the relevant gate: `git worktree add ../redesign-pN -b redesign/pN novy-dizajn`.
- Copy `.env.local` from `/Users/stefanec/STU_FIIT/Projects/evolvea_web/.claude/worktrees/novy-dizajn/.env.local` and run `npm ci`.
- Use its own dev port. Two `next dev` processes must not share one worktree.
- **No `package.json` changes** (no new dependencies are needed).
- Commit messages in Slovak, as the repo does. No Claude attribution lines (owner rule).
- Merge back into `novy-dizajn` only after the acceptance checks pass. Never push or deploy without the owner's go-ahead.

Demo accounts (README; password: not in the repo, pass it as E2E_PASSWORD):
- therapist `stuodstrelovaci+logoped@gmail.com`;
- parent with every exercise and an active subscription `+test` (Miško);
- parent with three weeks of data `+rodic1`;
- parent on a fresh trial `+rodic2`.

**Write tests (saving sessions) only with `+test`.**

### 6.2 Packages

#### P1 — Foundation: design system, fonts, i18n infrastructure (port 3101)

Owns:
- `styles/ds/{index,tokens,base,components,legacy-bridge}.css`
- `components/ds/**`
- `app/fonts.ts`
- `lib/ui/**` (text-scale cookie helpers, `getPortalRoot`)
- `i18n/request.ts`
- `messages/ev/{sk,en,de}.json`
- `scripts/check-messages.mjs`
- `scripts/check-css-collisions.mjs` (new)
- `app/(player)/layout.tsx`
- `app/(player)/loading.tsx`
- `tests/ds.test.ts` (optional: text-scale helpers, message merge)
- a temporary route `app/(player)/ds-gallery/page.tsx`: a component gallery for screenshots, deleted by P8. It is in the `(player)` group so no auth layout is needed; `proxy` does not gate it.

Delivers: §4 completely; the `ev` namespace; `DsRoot`, `AppNav`, form primitives, `Skeleton`, `ThemeSetting`,
`LanguageSetting`, `dsViewport`, and the extended `PlayerTopBar`/`Icon`. `(player)/layout.tsx` renders `DsRoot` and keeps importing `app.css` for the legacy tasks.

Acceptance:
- `npx tsc --noEmit`, `npm run lint` (0 errors), `npm test`, `node scripts/check-messages.mjs`, `node scripts/check-css-collisions.mjs` and `npm run build` all pass.
- The gallery page renders every component in light and dark at 390 and 1280 px (screenshots go outside the repo).
- `/` (landing) is pixel-identical to a baseline taken from `c2e279c` before any change, including after a client navigation `/login` → `/`.

#### P2 — Conversation content, types, data layer (no UI; port 3102 for checks)

Owns:
- `content/exercises/conversation/**`
- `content/exercises/SPEC.md`
- `public/illustrations/cv/**`
- `scripts/port-conversation-content.mjs` (new)
- `scripts/validate-exercises.mjs`
- `scripts/build-seed-sql.mjs`
- `supabase/seed/**`
- `lib/conversation/**`
- `lib/data/conversation.ts`
- `lib/exercises/types.ts`
- `tests/conversation.test.ts`
- `tests/exercises.test.ts`

Delivers: §2.1–2.8 and §2.10 content (about.{sk,en,de} with the web privacy text). Publish the
§2.4 signatures in the first commit (stubs are fine), so Wave-1 agents can code against them.

Acceptance:
- `node scripts/validate-exercises.mjs` reports 0 errors (73 + 20).
- `node scripts/build-seed-sql.mjs` regenerates both seed files. `exercises.sql` must be byte-identical for the 73 old rows.
- `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run build` pass.
- After G1, a one-off script run with the `+test` session calls the action logic and confirms:
  - an insert succeeds;
  - a second child id that the parent does not own is rejected by RLS;
  - an expired subscription returns `access` (use `+rodic2` only if their trial is expired, otherwise unit-test `hasAccess`).

#### P3 — Conversation player + player routes (port 3103)

Owns:
- `components/conversation/**`
- `styles/ds/screens/conversation-player.css`
- `messages/evPlayer/*`
- `app/(player)/app/play/**`
- `app/(player)/app/exercise/**`
- `app/(player)/therapist/**`

Delivers: §3.1.

Acceptance:
- tsc, lint, test and build pass.
- Screenshots (390 and 1280, light and dark) of: intro, read stimulus (cv-01), picture stimulus + viewer (cv-06), parent-instruction stimulus (cv-04), question before choice, after choice for needs (helper line visible), all-answers sheet, exit dialog, wrap-up. Use the review query in preview.
- A live run as `+test`: complete cv-01 with keys 1/2/3. The session row has `score_* = null` and the `detail.conversation` shape of §2.6, and a toast appears on `/app`.
- Leave mid-way, reopen `/app/play/cv-01`: it resumes at the same step.
- A plan item of a legacy type still opens `ExercisePlayer`.
- A therapist preview of a cv exercise does not save.
- The keyboard map works; focus moves to the step heading.

#### P4 — Legacy player chrome (port 3104)

Owns:
- `components/player/ExercisePlayer.tsx`
- `styles/ds/screens/legacy-player.css`
- `messages/evLegacy/*`

All other `components/player/*` files stay untouched unless a token-only fix is unavoidable. Any such fix must be listed in the merge note.

Delivers: §3.2.

Acceptance:
- tsc, lint, test and build pass.
- For **each of the 13 types**, open a therapist preview, play at least one item, quit through the dialog, and replay to done. One exercise per type, found through `/therapist/library` → Náhľad:

| type | slug |
|---|---|
| choice | `at-najdi-ineho-1` |
| sound_boxes | `pa-pocitaj-hlasky-1` |
| memory_sequence | `wm-zapamataj-poradie-1` |
| pairs | `wm-pexeso-1` |
| number_track | `at-ciselny-rad-1` |
| story_sequence | `na-usporiadaj-pribeh-1` |
| speech_items | `ar-hlaska-l-1` |
| guided_steps | `ar-gymnastika-1` |
| minimal_pairs | `ar-minimalne-pary-sykavky-1` |
| sound_hunt | `ar-kupel-hlasky-s-1` |
| sentence_builder | `na-stavaj-vety-1` |
| sorting | `vo-triedenie-1` |
| scene_directions | `vo-predlozky-1` |

- Screenshots of intro, strategy, play, self-eval and done in light and dark at 390 px.
- Two live saves as `+test` (one scored, one guided): `detail.metacognition`, `score_*` and `parent_note` are recorded exactly as before.

#### P5 — Parent area (port 3105)

Owns:
- `app/(parent)/**` (layout, all pages, loading, the redirect stubs `child/page.tsx` and `metodika/page.tsx`)
- `components/parent/**` (new)
- the parent-only legacy components `components/app/{TodayPath,ExerciseCard,PlanDomainGroups,WeekRhythm,SubscriptionBanner,SubscriptionManage,ChildSwitcher,ChildSettingsForm,RedeemInviteForm,CheckoutForm}.tsx`
- `styles/ds/screens/{home,detail,progress,about,profile,plan,messages,checkout}.css`
- `messages/evParent/*`
- `lib/parent/**` (incl. adding the `hasAccess` guard to `completeSessionAction`)
- `lib/data/parent.ts` (only if helpers are needed; keep the existing exports and tests green)
- `tests/aggregate.test.ts`

Delivers: §1 completely. Uses `MessageThread` and `SessionDetail` as black boxes (P6) and `/app/play/[slug]` (P3) by URL.

Acceptance:
- tsc, lint, test and build pass.
- Screenshots (390, 768 and 1280; light and dark): home for `+rodic1` (dose + areas), `+rodic2` (trial note), `+test`; age filter sheet; detail cv-06; `/app/plan`; Pokrok (with history sheet open on a legacy and a conversation session); Správy; Profil (every group); O metóde including `#metodika`; checkout.
- `/app/child` and `/app/metodika` redirect.
- The tab bar has 4 tabs and an unread dot.
- No percentages, streaks or emoji in the parent chrome (grep the rendered HTML for `%` and `🔥`).

#### P6 — Therapist portal + shared review components (port 3106)

Owns:
- `app/(therapist)/**`
- `components/therapist/**` (incl. `SessionDetail` + new `ConversationSessionDetail`)
- `components/exercises/**`
- `components/app/{AppShell,AppSidebar,AppTabs,MessageThread,ConfirmSubmit,TwoStepButton,SignOutButton,Skeleton}.tsx`
- `styles/report.css`
- `styles/ds/screens/therapist.css`
- `messages/evTherapist/*`
- `lib/therapist/**`, `lib/data/therapist.ts`, `lib/data/clinical.ts`, `lib/data/messages.ts`, `lib/data/unread.ts`

Delivers: §5 (therapist) + §2.9.

Acceptance:
- tsc, lint, test and build pass.
- Screenshots (1280 and 390, light and dark): dashboard triage, family detail (with a conversation session expanded), plan builder with a cv item (no support selector), library with the "Rozhovory" group, a conversation preview link, the exercise form, invites, referrals, and the report in print emulation with the "Rozhovory" section.
- Assign cv-03 to a child in the plan builder and publish → the parent sees it in "Od logopéda dnes" (coordinate with the `+test` family; restore the plan afterwards).
- `MessageThread` looks right inside both `/app/messages` and the family detail.

#### P7 — Auth + global state screens (port 3107)

Owns:
- `app/(auth)/**`
- `components/auth/**`
- `components/StateView.tsx`
- `app/error.tsx`, `app/not-found.tsx`, `app/global-error.tsx`
- `styles/ds/screens/{auth,state}.css`
- `messages/evAuth/*`
- `lib/auth/**` (no changes expected)

Delivers: §5 (auth).

Acceptance:
- tsc, lint, test and build pass.
- Screenshots of login, register, forgot and reset (light and dark, 390 and 1280), a 404 under `/app/nonexistent`, and the error boundary (temporary throw, not committed).
- Login → `/app` and → `/therapist` still work; the redirect for an already signed-in user still works.

#### P8 — Integration, cleanup, e2e, docs (port 3100; after G3)

Owns:
- `styles/app.css` (prune unused selectors with a usage scan of every `className` in `app/` and `components/`; keep everything the 13 tasks and the remaining legacy screens use)
- `messages/{sk,en,de}.json` (prune unused keys; `check-messages` stays green)
- `components/icons.tsx` (prune)
- deletion of now-unused `components/app/*` files and of the P1 gallery route
- `scripts/e2e-smoke.mjs`, `scripts/visual-audit.mjs`, `scripts/overflow-sweep.mjs`
- `README.md`, `AKO-TO-FUNGUJE.md`, `docs/REDESIGN.md`

Deleting a file owned by another package requires that package to be merged and the file to have no importers.

`e2e-smoke` must cover:
- the landing;
- parent login → home (dose + areas), plan, progress, messages, profile, checkout;
- a full conversation run (cv-15 with pictures) → Pokrok row with tier bar;
- legacy player intro → strategy → play → quit;
- therapist dashboard → family detail with the conversation session expanded → plan builder → library "Rozhovory" + preview → report.

Acceptance:
- Every script passes: `npx tsc --noEmit`, `npm run lint`, `npm test`, `node scripts/validate-exercises.mjs`, `node scripts/check-messages.mjs`, `node scripts/check-css-collisions.mjs`, `npm run build`, and `BASE_URL=http://localhost:3100 node scripts/e2e-smoke.mjs` with 0 failures.
- A full `visual-audit` sweep.
- The landing is pixel-identical to the P1 baseline.

### 6.3 File ownership summary (no file has two owners)

Frozen (nobody edits them):
- `app/layout.tsx`, `app/page.tsx`, `app/globals.css`
- `components/{Hero,DemoSection,Project,Info,SiteHeader,SiteFooter,Phone,LanguageSwitcher,ThemeToggle}.tsx`
- `proxy.ts`, `next.config.ts`, `package.json`, `package-lock.json`
- `supabase/migrations/**`, `supabase/functions/**`, `lib/supabase/**`, `lib/database.types.ts`
- `lib/billing.ts`, `lib/exercises/{categories,methodology}.ts`
- `components/player/*` except `ExercisePlayer.tsx`
- `content/exercises/*.json` (the 73)

The base `messages/*.json`, `styles/app.css` and `components/icons.tsx` are frozen until P8.

A package that needs a change in a file it does not own files a short change request in its merge note. The lead routes it to the owner, or to P8.

---

## 7. Risks and what must be verified

| # | Risk | Mitigation / verification |
|---|---|---|
| R1 | **RLS on conversation inserts.** | No policy change is needed: `sessions_insert` = `is_parent_of(child_id)`. Verify with `+test` (P2/P3): a positive insert, a negative insert for a foreign child, and a therapist (preview) that never inserts. Run `get_advisors` after G1 (read-only). |
| R2 | **Seeding the shared Supabase project.** The 20 rows become visible to the **currently deployed** old code: the therapist library lists them; the old preview and player show "brokenTitle" because the old `parseExerciseContent` throws on `conversation`; a therapist could assign them. | Gate G1 needs owner approval. Option (a): a Supabase dev branch for the redesign (`create_branch`, cost confirmation), with every worktree's `.env.local` pointed at it, and a production seed only at release. Option (b): seed the shared project directly, if there are no real therapists on production yet. The seed file only inserts or upserts the `cv-*` slugs. |
| R3 | **Subscription gate.** RLS does not know about subscriptions. | Gate the page (redirect) **and** the action (`hasAccess`) for conversation sessions. P5 adds the same server-side check to the legacy `completeSessionAction`, which closes a pre-existing gap. Verify with an expired-trial fixture or a unit test. |
| R4 | **SSR/hydration.** | Drafts come from `localStorage` through `useSyncExternalStore` with a `null` server snapshot (the card upgrades after mount, with no mismatch warning). Text scale comes from the cookie on the server. The theme comes from the existing pre-paint script (`suppressHydrationWarning` on `<html>` is already there). Greeting and day bucketing are computed on the server in Europe/Bratislava. next-intl gets `timeZone`. No `Date.now()` or `Math.random()` during render (lint `purity`). Portals mount only on the client. **Verify:** no hydration warnings in the browser console on any parent screen, with and without a draft. |
| R5 | **i18n.** | Run `check-messages` on all 7 file sets. ICU plurals in sk need `few`. The 11 leaf/parent renames. de completeness. Device-only privacy strings must not leak. `lang` attributes when the content language differs (de → sk). Namespace names must not collide with base keys (`player`, `parent`, … are taken, hence the `ev*` prefixes). |
| R6 | **CSS leakage and order.** | `.ev` + `:where()` scoping; the collision script; the landing pixel baseline before and after navigating app → `/`; legacy screens inside `.ev` keep their class-level styling (element resets have specificity 0,0,1). Screenshot every legacy task (P4) and therapist screen (P6). |
| R7 | **Toasts across layouts.** The player and parent layouts are different, so `<Toasts/>` remounts. | The module-singleton store keeps the pending toast. Verify the "Uložené do Pokroku." toast after finishing (P3). Fallback: `?saved=1` with a server-rendered `Note`. |
| R8 | **History/back behaviour** (D12). | Verify that Android Chrome back and desktop back from the player land on the previous page without a reload, and that the draft resumes. |
| R9 | **Score semantics** (D4). | Unit-test that `domainStats`, `trickyItems` and `trickyByExercise` ignore conversation sessions. Check the family-page averages with a conversation session present (line 117 filter). |
| R10 | **Content bundling on Vercel.** | The JSON comes in through a template dynamic import. Verify with `npm run build` + `next start` that `/app/play/cv-20` works from the production build (P3), and check the server bundle size. |
| R11 | **Fonts.** | Variable Inter + Fraunces (opsz) via a second next/font instance. Verify that Slovak diacritics (latin-ext) render, that the 650 weight renders, and that opsz changes between `ask` (40) and `quote` (18). The landing fonts are unchanged. |
| R12 | **Parallel dev servers.** | One worktree per package, a unique port, and `.env.local` copied in. Two `next dev` processes sharing one `.next/` directory conflict (cache/lock), so never run two in the same worktree. |
| R13 | **Test data in a shared DB.** | Write only with `+test`. Restore the `+test` plan after P6's assignment test. Do not delete sessions through the UI (there is none). |
| R14 | **React Compiler lint on ported code.** | Fix the listed `refs` / `set-state-in-effect` / `purity` errors; there are no `eslint-disable` lines in the repo today. |
| R15 | **Accessibility.** | 4 tabs at 320 px wide (labels 11 px; check that nothing truncates); 44 px targets; focus rings inside `.ev`; one `<h1>` per screen; skip link; reduced motion; the tier glyph + label + colour combination; 200 % zoom on player steps. |
| R16 | **Domain mapping side effects.** | Conversation sessions add to domain *session counts* for narrative / vocabulary / phonemic_awareness / guided in therapist views and goals, but never to percentages. State this in the therapist library note (P6 copy). |

---

## Appendix A — Routes after the redesign

| Route | Group | Notes |
|---|---|---|
| `/` | root | landing, unchanged |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | (auth) | restyled |
| `/app` | (parent) | Cvičenia |
| `/app/conversation/[slug]` | (parent) | detail, no tab bar |
| `/app/plan` | (parent) | Celý plán (sub-screen) |
| `/app/progress` | (parent) | Pokrok |
| `/app/messages` | (parent) | Správy |
| `/app/profile`, `/app/profile/about` | (parent) | Profil, O metóde (+ `#metodika`) |
| `/app/checkout` | (parent) | mock gateway |
| `/app/child`, `/app/metodika` | (parent) | redirect stubs |
| `/app/play/[slug]` | (player) | free conversation |
| `/app/exercise/[planItemId]` | (player) | plan item, dispatches by type |
| `/therapist/**` | (therapist) | restyled, same URLs |
| `/therapist/preview/[exerciseId]` | (player) | dispatches by type, no save |

## Appendix B — Verified facts this plan relies on

- `sessions` columns, the RLS policies and `exercises_select` are as quoted above: `supabase/migrations/20260702001523_init_evolvea_core.sql`, `…020000_plan_items_exercise_visibility.sql`, `…004835_subscriptions.sql`.
- `completeSessionAction` (`lib/parent/actions.ts`) computes the duration on the server, caps `detail` at 40 000 chars, and has no subscription check.
- `validate-exercises.mjs` and `build-seed-sql.mjs` read only top-level `content/exercises/*.json`.
- The locale comes from the `NEXT_LOCALE` cookie (`i18n/request.ts`), with no `timeZone` configured.
- `app/layout.tsx` imports `globals.css` globally and resolves the theme pre-paint to `light|dark`.
- `app.css` is imported by `AppShell`, `(player)/layout`, `(auth)/layout` and `StateView`.
- The collision sets (§4.3) and the lint findings (§3.1) were computed from the current sources.
- `evolvea_app`: 20 exercises, 135 questions, 6 answers per question, sk/en parity (`build-content.mjs`), pictures for exercises 6, 9, 13, 15, 18, 19, parent-only stimulus for 4, 5, 11.

---

## 8. Implementation status (after P8)

All packages P1–P8 are in the working tree. The plan above stays the reference;
where the implementation differs, `design/DESIGN-WEB.md` §9 (visuals) and this
section win.

### Open (needs the owner or the lead)

- **Live saves are not tested yet.** At the final QA (2026-12-04) the shared Supabase
  project was reachable and the 20 `cv-*` rows were present: Cvičenia shows the
  "Rozhovory" section, the detail and play routes open, the library has the group.
  Every flow was run up to the save with the real project. Still to run with `+test`
  only: `E2E_SAVE=1 node scripts/e2e-smoke.mjs`, the P3 live save (§6.2 P3), the two
  legacy live saves (P4), and the assign-cv-03 flow (P6, restore the plan after).
  Without the rows the web leaves conversations out (no section, stat or library
  group; the cv routes return 404; only `/therapist/preview/cv-06` works).
- **The demo data is older than 90 days** (June 2026), so Pokrok, the therapist
  dashboard, the child detail and the report show their empty states for every demo
  family. The filled states (history rows, tier bars, session sheets, sparklines)
  were last checked against the local stand-in, not against real rows.
- `intl-messageformat` (used by `tests/ds.test.ts`) is a transitive dependency of
  next-intl and is not listed in `package.json` (frozen).

### Changes against the plan

- **Fonts** are self-hosted variable files via `next/font/local` (`styles/ds/fonts/`),
  not a second `next/font/google` instance: two Google instances share the family
  names "Inter"/"Fraunces" and the browser picked the static faces (no `opsz`, no 650).
- **`styles/app.css`** was pruned by a class-usage scan from 5 677 to ~1 700 lines;
  it now holds only the 13 task components' styles and is imported by
  `ExercisePlayer` itself (no layout imports it). Rules that could match landing
  markup (`.btn…`) are scoped with `:where(.ev)`, so a client navigation from the
  app back to `/` no longer restyles the landing (the old `.info-card` leak is gone).
- **Base `messages/{sk,en,de}.json`** were pruned of unused keys (909 → 653 leaves;
  the old `auth`, `billing`, `messagesUi`, `metodika` and most `parent` keys).
  Still used: `common`, `domains`, `player` (task components + legacy player),
  `therapist.*`, `parent.redeem.errors`, the landing namespaces.
- **Deleted:** `components/icons.tsx`, `components/app/{AppShell,AppSidebar,AppTabs,
  SignOutButton,Skeleton}.tsx` and the 8 parent-only legacy components (P5),
  the `/ds-gallery` route. `TherapistSkeleton` lives in `components/therapist/`.
- Conversation answers in the parent's Pokrok sheet say "vybrali ste príklad"
  (`SessionDetail viewer="parent"`); the therapist keeps "rodič vybral príklad".
- `saveExerciseAction` rejects `content.type = "conversation"` (built-in only).
- The legacy player sends the parent to `/app/checkout` when the save is refused
  for missing access (`completeSessionAction` → `error: "access"`).
- Therapist portal (fix group): the library and plan-builder **area filter stays a
  native select pill** ("Oblasť: Všetky"), not the mockup's row of pills; it keeps
  the 20 areas reachable on phones with the platform picker. Pills size to the
  chosen option (`field-sizing: content`, Chrome/Edge; other browsers keep the
  longest-option width). The plan builder shows the Knižnica / Plán tabs up to
  899 px and the two panes from 900 px. The plan title is "Plán: {name}" (no
  genitive form is available). Conversation rows are recognised only when
  `is_builtin` (`contentFacts(content, isBuiltin)`), and `duplicateExerciseAction`
  refuses conversation content.
- Package deviations are listed in each package's merge note; the notable ones:
  goals in Pokrok show status words instead of numbers (DESIGN-WEB §9), the
  legacy player's top-bar link is "Sprievodca", the conversation player keeps the
  app's thumbnail strip, `/app/play/cv-05` offers the short-reflection follow-up.

### Verification scripts

`scripts/e2e-smoke.mjs` (read-only unless `E2E_SAVE=1`; reports unseeded
conversation rows as SKIPPED), `scripts/visual-audit.mjs` (390/768/1280, light and
dark, console/hydration/overflow/missing-message checks) and
`scripts/overflow-sweep.mjs` (320/390). Defaults: `BASE_URL=http://localhost:3100`,
the README demo accounts.

