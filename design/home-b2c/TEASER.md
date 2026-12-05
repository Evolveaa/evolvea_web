# Evolvea "/" for parents: TEASER rebuild · build brief

Status: editor's brief, 2026-12-05. Replaces the long page described in `SPEC.md` §1 (SPEC.md stays as history; the tokens in §3 still apply).
Source of truth for copy: the tables in §4 of this file. They go into `messages/evHome/{sk,en,de}.json`.

## 0. The idea in one paragraph

The current page explains everything. It runs 8,300 px at 1440 and 12,100 px at 390, with 10 sections, 4 steps, an interactive demo, 20 chips, 5 research diagrams, 168 dots, 6 tiles, 6 FAQs and 3 perks. The owner wants the opposite: a parent should feel "this is something big, I want in" and still not know everything. So the page **shows** three real moments and **withholds** the mechanics:

1. **One real exchange, live** (hero card). The app "whispers" the next line, and the visitor sees the magic happen without being told how it works.
2. **One bold claim about screens**: "You hold the phone. Your child does the talking." This hits the screen-time worry every parent has.
3. **Five worlds through a keyhole**: a giant **20** and five round "portholes" that show only a *fragment* of each real illustration, with the area name and nothing else. No descriptions, no conversation titles, no age filter.

Then comes proof (a compact research strip with real links), then the door (the closing invitation with the ticket).

**Withheld on purpose.** These ideas stay off the page: how the three answer levels work, the four steps, the conversation titles, per-age counts, the FAQ, the 168 hours, what you get, and the perks.

**Target length:** about 3,400 px at 1440 and about 5,200 px at 390, which is about 40 % of today's page.

### Honesty rules (unchanged, binding)
- No invented testimonials, numbers, logos or dates. The only numbers shown are **20**, **5**, **6–12**, **10–15 min**, **13** (sources) and the waiting-list count. Every one of them comes from data (catalog, about.json, sources.json, DB), not from copy, except "10–15 min". The count is shown only from `WAITLIST_COUNT_THRESHOLD` (100) up, as today.
- Every quote on the page is real app content loaded from `content/exercises/conversation/*`. None is typed into messages.
- Research claims stay modest and true to the cited work (see §3.4). The builder must not sharpen them.

---

## 1. Section list (5 sections + header + footer)

| # | Section | id | Kicker | Job |
|---|---|---|---|---|
| — | Header | — | — | logo · **Pre logopédov ↗** (only external link) · CTA |
| 1 | Hero | `#top` | `19:30` Pre rodičov detí 6–12 rokov | Promise + e-mail + live card (sphere, no words) |
| 2 | Moment | `#chvila` | — | "Telefón držíte vy. Slovo má dieťa." + one real picture with a real answer |
| 3 | Five worlds | `#svety` | — | Giant **20** + 5 portholes (fragments) + one caption line |
| 4 | Research | `#vyskum` | — | 4 source cards with real links + "Všetky zdroje (13)" |
| 5 | Closing | `#pozvanka` | `20:00` Dobrú noc | "Prvé večery sa ešte chystajú." + ticket + e-mail |
| — | Footer | — | — | Pre logopédov · Ochrana súkromia · **Prihlásiť sa** · info@evolvea.sk · language · data line · disclaimer |

**Cut entirely** (components and CSS are deleted, see §6): `#vecer` (4 steps), `#ukazka` (TryCard), `#oblasti` (AreasGrid with age filter), the 168 week, `#pre-koho` (6 tiles + pro link), `#otazky` (FAQ), the closing perks, the hero checks, the hero card title + mini perks, the waiting-list step 2 (age + interests), the success "next steps" list, and the words on both spheres.

Where the facts now live:

| Fact | Where |
|---|---|
| for parents of children 6–12 | hero kicker (`{lo}–{hi}` from catalog), and meta description |
| 20 conversations in 5 areas, with the 5 names | Five worlds (number + portholes with names), success ticket line |
| about 10–15 minutes an evening | Five worlds caption |
| the app tells the parent what to ask and what to say next | hero lead + live card |
| the parent holds the phone; the child only talks / sees a picture | Moment section |
| built on research | Research section |
| in Slovak | Five worlds caption |
| web + iPhone + Android | hero e-mail card, top-right |
| early access via the waiting list | header CTA, hero card badge, closing |
| data in the EU, deletion on request, /sukromie | footer data line + privacy link under each form |
| does not replace a speech therapist (disclaimer) | footer (once; it is removed from the research section) |

Section rhythm: `.hm-sec` padding-top stays `clamp(104px,14vw,180px)`, except the Moment section, which uses `clamp(88px,11vw,140px)` because it follows the hero tightly. The time kickers (`19:30`, `20:00`) are used **only** in the hero and closing (bookends of the evening). The middle sections have no kicker; the headline carries them.

---

## 2. Header

```
1440: [icon] Evolvea ............................ Pre logopédov ↗  |  (● Chcem skorý prístup)
 375: [icon] Evolvea ...................................... Pre logopédov ↗
```

- **Remove** the three anchor links (`Ako vyzerá večer`, `Rozhovory`, `Výskum`) and **remove** `Prihlásiť sa` (it moves to the footer).
- **Pre logopédov ↗**: a plain text link, 14px, `color: var(--soft)`, with a 12px north-east arrow SVG after the text (stroke 1.6, `currentColor`, 4px gap). On hover the colour changes to `var(--ink)` and the arrow moves 2px up-right (`transform: translate(2px,-2px)`, `.3s var(--ease)`). The arrow is the universal "this goes to another page" signal, and nothing else in the header has one. The link opens in the same tab (it is our own site) with `aria-label="Pre logopédov – iná stránka"` (`hdr.slpAria`).
- **Divider**: 1px × 18px `var(--line2)` between the link and the CTA (desktop only).
- **CTA** becomes a **filled** navy pill (`background: var(--acc); color: #FAFAF8`, 14px/500, padding 9px 18px, amber 6px dot kept). Filled means "action here" and the outlined/plain link means "elsewhere", so the two can never be confused. Behaviour as today: `href="#zoznam"` + `data-jump` (focus the hero e-mail field).
- **375–979px**: show the logo and **Pre logopédov ↗** only. The CTA is hidden (`.hm-mh`) because the e-mail field is in the first fold at 375. The current mobile rule `.hm-nav .hm-slpl{display:none}` must be **removed**. The SLP link is now always visible.
- The header stays non-sticky.

---

## 3. Sections

### 3.1 Hero (`#top`)

**Purpose:** in about 5 seconds the visitor gets the promise, sees the product working, and can leave an e-mail.

**1440** (two columns as today, `.hm-hero-grid` 1.1fr / 1fr):
- Left: kicker (`19:30` + "Pre rodičov detí 6 – 12 rokov"; no longer split into short/long). H1 has 3 lines as today, unchanged. The lead is **one** sentence pair, `max-width: 34ch`, which gives 2 lines at 1440. 32px gap, then the e-mail card (max-width 520px).
- Right: the sphere (`HeroOrb`) with `words` **removed**, plus the live card, positioned as today.
- No checks list. No count line unless ≥100 (then it sits under the card, as today).

**375:**
- Order: kicker, H1, lead (2 lines at 17px), e-mail card, 28px gap, live card.
- The sphere sits top-right behind the H1 as today, without words.
- Kicker fits on one line: `19:30` + "PRE RODIČOV DETÍ 6–12 ROKOV" at 11.5px with letter-spacing `.1em`. Shorten the decorative line before it to 16px below 400px.

**E-mail card** (hero, `placement="hero"`), from top to bottom:
1. Row: badge `● Skorý prístup` (left) · `Web · iPhone · Android` (right, 12.5px muted). This is **unchanged**.
2. Field + button row (unchanged component, unchanged validation, typo hint and honeypot). At 375 the button stacks under the field, as today.
3. **One line**, 13px `var(--muted)`: **"Napíšeme vám raz — keď spustíme."** followed by a middle dot and a tiny underlined link **"Ochrana súkromia"** → `/sukromie`. This is the whole consent text. Nothing else is written under the field.
- **Removed:** the card `h2` ("Buďte pri tom od prvého večera."), the old consent sentence, the mailto, the divider, and the mini perks row (Medzi prvými / Pomôžete nám ju vyladiť / Len to podstatné).
- On submit the entry is saved straight away, with **no step 2** (see §5). The button shows `Pridávame…` with the spinner while busy, then goes to the success state.

**Live card (`LiveCard`)**: keep it. It is the strongest teaser. Show **fewer lines**:
- Header: green dot + exercise title (e.g. "Mačiatko na strome") on the left; on the right `7 r.` muted. **Removed:** the avatar "Profil" chip and the minutes (`10–15 min`).
- Body: `SPÝTAJTE SA` + question. Then a row with the label `DIEŤA ODPOVEDÁ` on the left and **one** small tier chip on the right that fades in when typing ends (only the matching tier: Silná / Čiastočná / Potrebuje oporu, same glyph + colours as today). Then the typed answer.
- **Removed:** the three-chip row `.hm-mt`, which saves a full row. Showing only the result chip keeps the "the app understood the answer" moment without explaining the scale.
- `POVEDZTE` box: unchanged, but the text is cut to **at most 2 sentences** with `firstSentences(say, 2)` in `lib/home/load.ts`. The text is cut, never rewritten. Check all 3 picks visually; if the cut ends on a bare "Áno!", use 2 sentences after it, as today.
- Foot: "Skutočné otázky z aplikácie" + 3 dots. **Keep**, because this is the credibility line.
- Picks: the same 3 exchanges as today (cv-01 strong, cv-18 partial, cv-03 needs). The mechanics (IO start, pause on hover/focus, reduced motion = first exchange still) stay unchanged.

### 3.2 Moment (`#chvila`)

**Purpose:** the one emotional hook that no feature list can give: *no screen for the child.* It covers the facts "parent holds the phone" and "the child only talks / sees a picture".

**1440:** two columns, 5fr / 6fr, `align-items: center`, column gap 64px.
- Left: H2 in two lines ("Telefón držíte vy." / "Slovo má dieťa.") at `.hm-h2` size bumped to `clamp(2.2rem,4.8vw,3.8rem)`. The second line is in `var(--acc)`. Under it, one line in `.hm-lead` style, `max-width: 36ch`.
- Right, the **scene** (max-width 560px), built from real content of **cv-15, question 1** (`data.tryCard`, already loaded):
  - A rounded card (radius 22px, white, `var(--line)` border, soft shadow as `.hm-live`) holding the picture `ex15-1.svg` (apple, orange, banana, red car) at 4:3 and full card width, with the alt text from content.
  - **Parent bubble** (top-left, overlapping the card edge by 24px, rotated −2°): a small pill on `var(--acc)`, white text 15px. The micro-label `Vy` is shown in 11px caps with .7 opacity, followed by the **last sentence of the real question**, "Čo z toho sem nepatrí?" (`lastSentence(question)`; add a tiny helper next to `firstSentences`).
  - **Child bubble** (bottom-right, overlapping by 28px, rotated 1.5°): a white bubble with a 1px border and Fraunces italic 19px in `var(--blue)`. The micro-label `Dieťa` comes before the **real strong answer #1**: „Červené auto, lebo ostatné tri sú ovocie, ktoré sa dá jesť." (cv-15 q1 strong[0]; in the EN/DE locale it comes from the en content, as everywhere else on the page).
  - Caption under the scene, 12.5px muted, centred: "Skutočná otázka a odpoveď z aplikácie".
  - Motion (not under reduced motion): the bubbles fade/rise in with `data-r` stagger (parent 0, child 2). Nothing loops.
- The picture is what the child sees, the bubble is what the child says, and the parent's line comes from the phone. The section therefore *shows* the mechanic in one glance without explaining it.

**375:** H2 (2 lines at about 34px), one line (2 lines max at 16.5px), 28px gap, then the scene at full width (343px). The parent bubble is pinned top-left at −14px and the child bubble bottom-right at −18px. Neither may exceed 300px width (the child answer wraps to 2–3 lines; that is fine for a quote). Add 24px bottom padding so the child bubble does not collide with the caption.

**Reused:** the `tryCard` data (picture, question, answers) from `lib/home/load.ts`; the `.hm-live` card shadow/border tokens; `q()` quote marks from `rich.tsx`. **Removed:** `TryCard.tsx` itself (the interactive tier demo).

### 3.3 Five worlds (`#svety`)

**Purpose:** the "it's big" moment (one giant number) plus curiosity (fragments, not explanations). It covers 20 conversations, 5 areas with names, 10–15 min, and in Slovak.

**1440:**
- Top row, two columns (auto / 1fr, `align-items: end`, gap 40px):
  - Left: **`20`** in `.hm-big168` style (`clamp(6rem,17vw,13.5rem)`, `var(--acc)`, tabular), with `data-count={total}` so HomeFx counts it up once, as the 168 did.
  - Right, bottom-aligned with the number's baseline: one line at H2 weight 500, `clamp(1.6rem,2.6vw,2.2rem)`, "rozhovorov v piatich oblastiach." Then the second sentence in `var(--soft)`: "Každý večer iný."
- 64px gap, then the **portholes**: 5 circles in one row, `display: grid; grid-template-columns: repeat(5, 1fr); gap: 28px`.
  - Each circle is about 190px in diameter, `aspect-ratio: 1; border-radius: 50%; overflow: hidden`, with an inset hairline `box-shadow: inset 0 0 0 1px rgba(25,24,19,.06)`.
  - Each holds the real area illustration with `object-fit: cover`, **zoomed to a fragment** (`transform: scale(var(--z)); object-position: var(--pos)`). Per-area tuning so you see a *detail*, not the scene:
    - Príbehy `ex06-1.svg`: the red balloon (`--z: 2.2`, `--pos: 62% 18%`)
    - Logika `ex19-1.{lang}.svg`: the volcano and dotted path (`--z: 2`, `--pos: 55% 45%`)
    - Pocity `/home/pocity.svg`: the half apple passed between hands (tune to the hands)
    - Hlásky a slová `ex18-1.{lang}.svg`: part of the word VODA (tune)
    - Premýšľanie `/home/premyslanie.{sk|en}.svg`: the "7" on the scale (tune)
    The builder tunes `--z/--pos` by eye at 1440 and 375. Rule: no complete scene, and the fragment must still be recognisable as something.
  - Under each circle, centred and 14px below: the area name only (`talks.stories` …), 15.5px/500 `var(--ink)`, with a 7px colour dot before it in the area colour (`--c-stories` …). No count, no ages, no description.
  - Hover (desktop, `(hover:hover)` and no reduced motion): the circle scales 1.03 and the image eases to `--z` × 0.8 over .6s. It *peeks out* a bit more but still not the whole scene.
  - Alt text: reuse `talks.alt*` (describes the full picture; fine).
- 36px gap, then **one caption line**, centred, 14px `var(--muted)`: "Po slovensky. Zvyčajne 10 – 15 minút za večer."

**375:**
- The number `20` (about 6rem) and the line stack: number, then the line under it (left-aligned).
- Portholes: a grid of 6 columns where each circle spans 2 (3 in the first row) and the 2 in the second row are centred (`grid-column: 2 / span 2` and `4 / span 2`). Circles are about 98px, gap 14px horizontal and 22px vertical, with names at 13.5px. "Hlásky a slová" may wrap to 2 lines; set `text-wrap: balance`.
- The caption is left-aligned and fits on 1 line at 13px.

**Reused:** `data.total`, `data.areaCount`, `data.areas` (order and colour), `data.art`, the illustration paths from `AreasGrid`, `talks.{area}` names and `talks.alt*`, and `.hm-big168` + `data-count`. **New:** a small server component `components/home/AreaPortholes.tsx` with no client JS except CSS hover. **Removed:** `AreasGrid.tsx` (age filter, chips, descriptions, `?filter=`), the `talks.*D`, `ageQ`, `all`, `resAll`, `resAge`, `fit`, `ages`, `thinkQ` and `thinkW` keys.

The number and the "five" words come from data through ICU (`{n}` and `{areas, select, 5 {piatich} …}`). If the catalog changes, the copy follows.

### 3.4 Research (`#vyskum`)

**Purpose:** make it believable in about 4 seconds, with **real links**. This is a strip, not a lecture.

**1440:**
- H2 (one line): "Každá otázka má svoj dôvod."
- One line under it (`.hm-lead`, `max-width: 52ch`).
- 40px gap, then **4 cards** in a row (`grid-template-columns: repeat(4,1fr); gap: 16px`). Each card is white with a 1px `var(--line)` border, radius 16px, padding 22px, and min-height 200px. Inside it:
  1. Meta line, 12.5px `var(--muted)`, tabular: **`Whitehurst a kol. · 1988`**
  2. Claim in Fraunces 19px/1.32 `var(--ink)`, at most 3 lines at this width (about 70 characters).
  3. Bottom-aligned link (`margin-top: auto`), 13.5px/500 `var(--acc)`: **`Štúdia ↗`** (or `Správa ↗` for reports, `Kniha ↗` for books; see below). The link opens with `target="_blank" rel="noopener noreferrer"`, and its aria-label is `"{label}: {authors} {year} (otvorí sa v novom okne)"`.
  - The whole card is **not** a link. Only the link is, so the target stays honest and small.
- 20px gap, then the disclosure `<details>` **"Všetky zdroje (13)"** (reuse the `.hm-refs` styling). When open it shows an `<ol>` with all sources in the about.json order. Each item has the full citation text (13.5px `var(--soft)`) followed by ` ↗` linking to the source `url`. If a source has no `url` in sources.json, show the citation without a link (never a fake or search link). The count `(13)` comes from the data length.
- **Removed here:** the 5 pillar cards, the diagrams (`ResearchArt.tsx`: Cycle, StoryArc, Scaffold, Scale, Elkonin), the source chips without links, and the disclaimer box (the disclaimer moves to the footer).

**375:** the H2 wraps to 2 lines. The 4 cards become a **vertical stack** of compact rows. Each row has the claim (Fraunces 17px, 2–3 lines), then a meta row with `Autor · rok` on the left and `Štúdia ↗` on the right. Padding is 18px, the gap 10px. The disclosure follows, and its list items wrap naturally.

**Data:** the links come from `content/exercises/conversation/sources.json`, which is being produced in parallel. Read them **by key**. The expected keys follow `SourceId` in `lib/conversation/sources.ts`, extended to all 13: `whitehurst`, `zevenbergen`, `wwc`, `stein`, `vygotsky`, `wood`, `vanloon`, `roebers`, `eef`, `flavell`, `mikulajova`, `elkonin`, `adams`. If the parallel file uses other keys, map them by author + year; do not rename its keys. The expected fields per entry are `authors` (short label, e.g. "Whitehurst a kol." / "Whitehurst et al."), `year`, `citation` (full APA, or fall back to `about.references[i]`), `url`, and `type` (`article` | `report` | `book` | `chapter`). The label maps from `type`: article/chapter → `res.study` (Štúdia), report → `res.report` (Správa), book → `res.book` (Kniha). Load the file in `lib/home/load.ts` → `HomeData.sources` (featured 4 + all 13).

**Featured 4** (keys in this order). Each needs a working `url`. If one has none, fall back in the order `mikulajova` → `stein` → `flavell`.

| key | meta (sk) | claim (sk) — keep exactly this modest |
|---|---|---|
| `whitehurst` | Whitehurst a kol. · 1988 | Keď sa rodič pri knihe pýta a dieťa rozpráva, reč sa rozvíja rýchlejšie. |
| `wwc` | What Works Clearinghouse · 2007 | Nezávislé hodnotenie štúdií: dialogické čítanie pomáha rozvoju reči. |
| `wood` | Wood, Bruner & Ross · 1976 | Najviac pomôže nápoveda v pravú chvíľu, nie hotová odpoveď. |
| `eef` | EEF · 2021 | Premýšľať o vlastnom myslení sa deti dajú naučiť. A pomáha im to. |

The claims are paraphrases of what the works actually say: Whitehurst's title is *Accelerating language development…*, WWC rates dialogic reading's effect on oral language, Wood/Bruner/Ross introduced *scaffolding*, and EEF's guidance report is on metacognition. **Do not add effect sizes or "months of progress".** Before shipping, open each `url` and confirm that it lands on that exact work (DOI or publisher/IES/EEF page).

### 3.5 Closing (`#pozvanka`, dark)

**Purpose:** the door. Keep the night mood; cut everything else.

**1440:** two columns as today (`.hm-night-in`).
- Left: kicker `20:00 · Dobrú noc`, then the H2 "Prvé večery sa / *ešte chystajú.*" (unchanged, amber em). **Removed:** the lead paragraph and the 3 perks (they promised extra e-mails and feedback questions).
- Right: the closing card, with the ghost ticket (unchanged) and then the field + button. Under them goes the same single line, "Napíšeme vám raz — keď spustíme. · Ochrana súkromia". **Removed:** the `h3` "Zapíšte sa na zoznam." (the ticket + H2 already say it; the field keeps its sr-only label).
- `NightOrb`: **remove the words** (`orb.n1–n3`) and keep the dots and amber synapses.
- Vertical rhythm: the H2's top aligns with the ticket's top. The section padding stays as today.

**375:** kicker, H2 (3 lines at about 2.5rem), 32px gap, card (ticket, field, stacked button, line). The night orb stays top-right, as today.

---

## 4. Copy (final), SK / EN / DE

Rule: no paragraph over 2 lines at 375 or 1440. Use real dashes and Slovak quotes („…"). `{lo}`/`{hi}`/`{n}`/`{areas}` come from data.

### Header
| key | sk | en | de |
|---|---|---|---|
| hdr.slp | Pre logopédov | For speech therapists | Für Logopäden |
| hdr.slpAria | Pre logopédov – iná stránka | For speech therapists – another page | Für Logopäden – andere Seite |
| hdr.cta | Chcem skorý prístup | Get early access | Frühen Zugang sichern |

(The ↗ is an SVG, never part of the string. Delete `hdr.evening`, `hdr.talks` and `hdr.research`. Keep `hdr.login`, which the footer uses.)

### Hero
| key | sk | en | de |
|---|---|---|---|
| hero.kicker | Pre rodičov detí {lo} – {hi} rokov | For parents of children aged {lo}–{hi} | Für Eltern von Kindern von {lo} bis {hi} |
| hero.h1a / h1b / h1c | Večer, keď sa / vaše dieťa / *rozhovorí.* | The evening / your child / *opens up.* | Am Abend, / wenn Ihr Kind / *erzählt.* |
| hero.lead | Aplikácia vám našepká, čo sa spýtať. A čo povedať potom. | The app whispers what to ask. And what to say next. | Die App flüstert Ihnen zu, was Sie fragen. Und was Sie danach sagen. |
| wl.badge | Skorý prístup | Early access | Früher Zugang |
| wl.platforms | Web · iPhone · Android | Web · iPhone · Android | Web · iPhone · Android |
| wl.placeholder | váš@email.sk | you@email.com | ihre@email.de |
| wl.submit | Chcem skorý prístup | Get early access | Frühen Zugang sichern |
| wl.submitting | Pridávame… | Adding you… | Wird eingetragen… |
| **wl.once** (replaces wl.consent) | Napíšeme vám raz — keď spustíme. | We'll write to you once — when we launch. | Wir schreiben Ihnen einmal – zum Start. |
| wl.consentLink | Ochrana súkromia | Privacy | Datenschutz |
| wl.count (only ≥100) | Na zozname je už {n} rodín. | {n} families are already on the list. | Schon {n} Familien stehen auf der Liste. |
| hero.liveNote | Skutočné otázky z aplikácie | Real questions from the app | Echte Fragen aus der App |

(Keep `common.askLabel`, `common.sayLabel`, `hero.childAnswers`, the tier labels and the aria labels. Delete `hero.kickerShort`, `hero.kickerLong` and `hero.c1–c3`.)

### Moment
| key | sk | en | de |
|---|---|---|---|
| moment.h2a | Telefón držíte vy. | You hold the phone. | Das Handy halten Sie. |
| moment.h2b | Slovo má dieťa. | Your child does the talking. | Das Wort hat Ihr Kind. |
| moment.line | Žiadna obrazovka pre dieťa. Nanajvýš obrázok, ktorý mu ukážete. | No screen for your child. At most a picture you show them. | Kein Bildschirm fürs Kind. Höchstens ein Bild, das Sie ihm zeigen. |
| moment.you | Vy | You | Sie |
| moment.child | Dieťa | Child | Kind |
| moment.note | Skutočná otázka a odpoveď z aplikácie | A real question and answer from the app | Echte Frage und Antwort aus der App |

### Five worlds
| key | sk | en | de |
|---|---|---|---|
| worlds.line | {areas, select, 5 {rozhovorov v piatich oblastiach.} other {rozhovorov v # oblastiach.}} | {areas, select, 5 {conversations in five areas.} other {conversations in # areas.}} | {areas, select, 5 {Gespräche in fünf Bereichen.} other {Gespräche in # Bereichen.}} |
| worlds.line2 | Každý večer iný. | A different one every evening. | Jeden Abend ein anderes. |
| worlds.caption | Po slovensky. Zvyčajne 10 – 15 minút za večer. | Starting in Slovak. Usually 10–15 minutes an evening. | Zum Start auf Slowakisch. Meist 10–15 Minuten pro Abend. |
| talks.stories … thinking | Príbehy · Logika · Pocity · Hlásky a slová · Premýšľanie | (keep current en) | Geschichten · Logik · Gefühle · Laute und Wörter · Nachdenken |

(For the SK noun after the number, use `rozhovorov` for 20. If `total` is not 20, wrap the noun in a plural ICU like `common.convCount` and render the number separately.)

### Research
| key | sk | en | de |
|---|---|---|---|
| res.h2 | Každá otázka má svoj dôvod. | Every question has a reason. | Jede Frage hat ihren Grund. |
| res.lead | Stojí na výskume o tom, ako sa deti učia rozprávať a premýšľať. | It's built on research into how children learn to talk and think. | Dahinter steht Forschung dazu, wie Kinder sprechen und denken lernen. |
| res.c.whitehurst | Keď sa rodič pri knihe pýta a dieťa rozpráva, reč sa rozvíja rýchlejšie. | When a parent asks and lets the child tell the story, language develops faster. | Wenn Eltern beim Vorlesen fragen und das Kind erzählt, entwickelt sich die Sprache schneller. |
| res.c.wwc | Nezávislé hodnotenie štúdií: dialogické čítanie pomáha rozvoju reči. | An independent review of the studies: dialogic reading helps oral language. | Unabhängige Prüfung der Studien: Dialogisches Lesen fördert die Sprache. |
| res.c.wood | Najviac pomôže nápoveda v pravú chvíľu, nie hotová odpoveď. | What helps most is a hint at the right moment, not the answer. | Am meisten hilft ein Hinweis im richtigen Moment, nicht die fertige Antwort. |
| res.c.eef | Premýšľať o vlastnom myslení sa deti dajú naučiť. A pomáha im to. | Children can learn to think about their own thinking. And it helps them. | Kinder können lernen, über ihr eigenes Denken nachzudenken. Und es hilft ihnen. |
| res.c.mikulajova (fallback) | Hry s hláskami upravené pre slovenčinu. | Sound games adapted for Slovak. | Lautspiele, für das Slowakische angepasst. |
| res.c.stein (fallback) | Deti lepšie rozumejú príbehu, keď poznajú jeho stavbu. | Children understand a story better when they know how it's built. | Kinder verstehen Geschichten besser, wenn sie ihren Aufbau kennen. |
| res.c.flavell (fallback) | Kto vie, ako premýšľa, premýšľa lepšie. | Knowing how you think helps you think better. | Wer weiß, wie er denkt, denkt besser. |
| res.study / report / book | Štúdia / Správa / Kniha | Study / Report / Book | Studie / Bericht / Buch |
| res.all | Všetky zdroje ({n}) | All sources ({n}) | Alle Quellen ({n}) |
| res.newTab | (otvorí sa v novom okne) | (opens in a new tab) | (öffnet in neuem Tab) |
| res.meta.* | from `sources.json` `authors` (sk uses "a kol.", en "et al.", de "et al.") + `year` | | |

### Closing
| key | sk | en | de |
|---|---|---|---|
| close.time / kicker | 20:00 · Dobrú noc | 8:00 pm · Good night | 20:00 · Gute Nacht |
| close.h2a / h2b | Prvé večery sa / *ešte chystajú.* | The first evenings are / *still being prepared.* | Die ersten Abende / *werden noch vorbereitet.* |
| (line under field) | = wl.once | | |

(Delete `close.lead`, `close.p1–p3*` and `close.cardTitle`. Keep `close.ticketEmail`.)

### Success state
| key | sk | en | de |
|---|---|---|---|
| wl.ok.kicker | Ste na zozname | You're on the list | Sie stehen auf der Liste |
| wl.ok.title | Svetlo je zapnuté. | The light is on. | Das Licht ist an. |
| wl.ok.ticketKicker / ticketTitle | Skorý prístup · Evolvea / Prvé večery | (keep) | (keep) |
| wl.ok.lineNone | (keep: "V aplikácii čaká **20 rozhovorov** v 5 oblastiach.") | (keep) | (keep) |
| **wl.ok.once** | Ozveme sa raz — keď spustíme. | We'll be in touch once — when we launch. | Wir melden uns einmal – zum Start. |
| wl.ok.shareTitle | Poznáte rodinu, ktorej by sa to hodilo? | Know a family who'd like this? | Kennen Sie eine Familie, der das gefallen würde? |
| wl.ok.shareSub | Pošlite jej svoj odkaz. | Send them your link. | Schicken Sie ihr Ihren Link. |
| wl.ok.shareText | Evolvea: večerné rozhovory s dieťaťom. Skorý prístup tu: | Evolvea: evening conversations with your child. Early access here: | Evolvea: Abendgespräche mit Ihrem Kind. Früher Zugang hier: |
| copy / copied / whatsapp / email / share / mailSubject | (keep) | (keep) | (keep) |

(Delete `wl.ok.lineAge`, `wl.ok.n1t–n3b`, `wl.ok.weekLabel` if the week row goes (see §5), all of `wl.s2.*`, `wl.int.*`, `wl.perk1–3` and `wl.perksLabel`.)

### Footer
| key | sk | en | de |
|---|---|---|---|
| foot.tagline | večerné rozhovory, ktoré rozvíjajú reč a myslenie | (keep) | (keep) |
| hdr.login (now footer) | Prihlásiť sa | Sign in | Anmelden |
| foot.privacy | Ochrana súkromia | Privacy | Datenschutz |
| **foot.data** | Údaje sú v EÚ. Na požiadanie ich vymažeme. | Your data stays in the EU. We delete it on request. | Ihre Daten bleiben in der EU. Auf Wunsch löschen wir sie. |
| disclaimer | from `about.{lang}.json` (unchanged) | | |

### Meta
| key | sk |
|---|---|
| meta.title | Evolvea — večer, keď sa vaše dieťa rozhovorí |
| meta.description | Krátke večerné rozhovory s dieťaťom od {lo} do {hi} rokov. Aplikácia vám našepká, čo sa spýtať a čo povedať potom. Skorý prístup cez zoznam. |
EN/DE follow the same pattern from the hero strings.

Delete these message blocks completely: `evening`, `try`, `wk`, `gets`, `faq`, `orb`, the old `res.*` (pillars, cycle, p1–p5), and the old `talks.*` apart from the 5 names and 5 alts.

---

## 5. Waiting list: one step, then done

- **`WaitlistProvider.begin()`** now calls the server action immediately with `{ age: null, interests: [] }`. The busy state lives on the form button (spinner + `wl.submitting`). Remove `Phase "step2"` and `save()` (or keep `save` internal). Bounce handling (the server rejects the address → back to the form with the e-mail and the "invalid" message) and error handling (`rate`, `unknown` shown under the field) stay unchanged.
- **`WaitlistCard.tsx`**: delete `Step2`, `useIntNames`, `COLOR` and the mini perks. `FormStep`: no `h2`/`h3`, and `wl.once` + the privacy link replace the consent (keep `id="{idp}-c"` for `aria-describedby`).
- **Success (`OkStep`)**, from top to bottom: bulb mark + `Ste na zozname` + **"Svetlo je zapnuté."** Then the ticket, whose tags are **only the masked e-mail**, plus the line `wl.ok.lineNone` and the 7-day row (keep it, because it lights up nicely; aria `wl.ok.weekLabel`). Then **one line** `wl.ok.once` (14px muted, centred under the ticket). Then the share block (link `?od=` via `shareUrl(code)`, Copy / WhatsApp / E-mail / native Share), unchanged. **Removed:** the `ol.hm-next` 3-step list (with "Pomôžete nám ich vyladiť" / "Občas sa spýtame"), the age tag, and the `lineAge` branch.
- Both cards still switch to success together (the provider is shared), and focus moves to the card the visitor used. The hero sphere burst on success stays.
- **Consent/privacy consistency (required, same PR):**
  - `lib/waitlist/core.ts`: bump `CONSENT_VERSION` to the ship date, because the consent text changed in substance (no "occasional question" any more).
  - `messages/evHome/*` `privacy.*`:
    - `wl2` becomes "pri starších zápisoch aj vek dieťaťa a záujmy, ak ste ich vyplnili" (old rows still hold them).
    - `purposeP` becomes "Aby sme vám raz napísali, keď Evolvea spustí prvé večery. Zdieľací kód slúži na to, aby sme vedeli, že vás pozval niekto známy." The sentences about occasional opinion questions and age/interests are dropped.
    - Update the "Platí od" date in `privacy.lead`.
    - EN/DE follow the same changes.
  - The server action and DB keep accepting `age`/`interests` (nullable), so no migration is needed. `INTEREST_KEYS` can stay in core for the server.

---

## 6. Code changes: reuse / remove

**Keep and modify:**
- `HomePage.tsx`: rewrite the JSX to the 5 sections above. Remove the `GETS`/`PERKS` arrays and the `Check`/`Plus`/`Av` icons.
- `LiveCard.tsx`: header simplified, single tier chip, no `.hm-mt` row.
- `Orbs.tsx`: no `words` on `HeroOrb` or `NightOrb`. `HomeOrb.tsx` stays as is (`words` is optional; just pass none).
- `WaitlistCard.tsx` and `WaitlistProvider.tsx`: §5.
- `HomeFx.tsx`: unchanged (it counts `[data-count]` on the 20).
- `HomeLang.tsx` and `rich.tsx`: unchanged.
- `lib/home/load.ts`:
  - drop `evening`, `references` (replaced by `sources`) and `catalog` titles from the payload (keep the counts);
  - add `sources` and `moment: { picture, question: lastSentence(q.text), answer: strong[0].quote }` from cv-15;
  - cut `say` to 2 sentences;
  - the `ex01` load stays (live card).
- `lib/home/data.ts`: add `lastSentence()`. Remove `eveningScreens` if it is unused. `tryCard` can be replaced by the smaller `moment` picker.
- `styles/home.css`: delete the rules for the removed parts (`hm-steps*`, `hm-stp*`, `hm-scr*`, `hm-sdots`, `hm-lit-room`, `hm-demo-grid`, `hm-legend`, `hm-principle`, `hm-try*`, `hm-ages-*`, `hm-seg`, `hm-areas`, `hm-ar*`, `hm-why-grid`, `hm-pl`, `hm-feat`, `hm-viz`, `hm-src`, `hm-disc`, `hm-wk`, `hm-cap168`, `hm-lg`, `hm-prins`, `hm-gets`, `hm-get`, `hm-pro`, `hm-faq*`, `hm-perks`, `hm-perks-mini`, `hm-checks`, `hm-opt-lbl`, `hm-chips`, `hm-step2-actions`, `hm-next`, `hm-mt`). Add `hm-moment*`, `hm-ports*` and `hm-srcs*` (research cards). Keep `.hm-big168` (renamed `.hm-bignum`) and `.hm-refs`.

**New:**
- `components/home/AreaPortholes.tsx` (server)
- `components/home/MomentScene.tsx` (server)
- `components/home/SourceCards.tsx` (server: 4 cards + the `<details>` list)

**Delete:** `StepsList.tsx`, `TryCard.tsx`, `Week168.tsx`, `ResearchArt.tsx` and `AreasGrid.tsx` (check that `grep -r` finds no other importer; `/pre-logopedov` uses `components/landing/*`, not these).

**Tests (`tests/home.test.ts`):** keep the age-span, area-stats, share-link, counter-threshold and namespace tests. Update "live exchange and the interactive card…" to test the `moment` picker and the 2-sentence `say` cut. Add tests for the following:
- `sources.json` has 13 entries, each with `citation`.
- The 4 featured keys exist and have an `https://` `url`.
- `begin()` sends `{age:null, interests:[]}`.
- No `evHome` key references "občas" / "názor" (a regression guard on the promise).

**Acceptance checks (screenshots at 375 / 390 / 1440, `?static=1` and animated):**
1. The header has no anchors and no "Prihlásiť sa"; "Pre logopédov ↗" is visible at 375.
2. No floating words on either sphere.
3. Every paragraph is ≤ 2 lines at 375 and 1440.
4. There is no age choice anywhere (no filter, no step 2).
5. Under each e-mail field there is exactly one line plus the privacy link.
6. Every research link opens the exact work, and the disclosure shows 13.
7. The success state shows the ticket, one "once" line and the share link with `?od=`, and no promise of other e-mails.
8. The footer has Pre logopédov · Ochrana súkromia · Prihlásiť sa · info@evolvea.sk · SK/EN/DE · the data line · the disclaimer.
9. The page height is about 3.4k px at 1440 and about 5.2k px at 390.
10. axe: 0 violations; reduced motion shows the first live exchange complete and the bubbles static.

---

## 7. Footer (inside the dark closing section, as today)

```
1440:  Evolvea · večerné rozhovory, ktoré rozvíjajú reč a myslenie        Pre logopédov ↗ · Ochrana súkromia · Prihlásiť sa · info@evolvea.sk        [SK EN DE] © 2026
       Údaje sú v EÚ. Na požiadanie ich vymažeme.  Evolvea podporuje rozvoj reči… (disclaimer, 12.5px, night-mute)
 375:  Evolvea · tagline
       Pre logopédov ↗
       Ochrana súkromia
       Prihlásiť sa
       info@evolvea.sk        (links stacked, 15px, 44px tap rows)
       [SK EN DE]  © 2026
       data line
       disclaimer
```
- "Prihlásiť sa" → `/login`: a plain link, the same weight as the others (it is not promoted).
- "Pre logopédov" gets the same ↗ SVG as in the header (consistency: ↗ = another page).
- The disclaimer appears **only here** now.
