# Evolvea · Design v2 — implementation spec

**Base.** Editorial Calm: Fraunces display type, the landing page's paper and ink, a static dot sphere ("guľa"), and five muted areas.

**Grafts.**
- From Clinical Premium:
  - the icon blue as the action colour
  - the player top bar and the two-pane desktop player
  - the neutral "Povedzte" card
  - the 3-across fact tiles
  - dated author chips
  - the privacy tiles
- From Soft Product:
  - the icon-geometry brand panel
  - the tilted print stacks
  - equal-size tier tiles
  - "Bez bodov a bez známok"
  - the full-height picture pane

**Mockup.** `mockup.html` is self-contained.
- Open it as is to see the board.
- For one screen, use `?f=<onb|home|detail|player|progress|empty|method|profile>&v=<m|d>&t=<light|dark>`.
- Rendered shots are in `shots/`.
- Sources are in `src/`. Build with `node src/build.mjs`, then shoot with `node src/shoot.mjs`.

Everything is CSS + inline SVG inside `.ev`. Dark mode is `[data-theme="dark"] .ev`. Mobile switches to desktop with **one container query, `@container scr (min-width: 900px)`**, on `.screen { container: scr / inline-size }`. The same markup serves 375 → 1440 px and the app's web view.

---

## 0. Trust rules (non-negotiable; check every PR against these)

1. **One primary action per screen.** Only `.btn` is filled with `--accent`, and there is one per screen.
   - Everything else uses `.btn-2` (outline), `.link`, or a card.
   - The player's back control is an outline icon button.
2. **Nothing moves by itself.**
   - The sphere is static everywhere in the product. The rotating Orb lives only on the landing page.
   - No loops, autoplay, shimmer or pulsing.
   - Motion happens only right after a parent's tap (§9).
   - `prefers-reduced-motion: reduce` sets every duration to 0.
3. **No streaks, flames, scores, percentages, rings, "x z y" completion ratios, badges or collection mechanics.**
   - Counts of things are allowed: "8 rozhovorov", "44 odpovedí", "21 / 14 / 9".
   - Ratios of progress are not allowed. The only exception is the in-conversation position line "Otázka 3 z 8", which is where you are, not how well you did.
   - The catalogue has **no "tried" marks**. Pokrok shows what was tried.
4. **"Potrebuje oporu" is never shown as worse.**
   - All three tiers use equal-size tiles and equal-weight glyphs (filled / half / ring), and their hues do not rank: sage, ochre, lavender. Red is never used.
   - The caption is always "Úroveň opisuje odpoveď, nie dieťa. Žiadna nie je horšia."
   - The player **does not repaint** when a tier is tapped. The level shows only in the small `.lvl` tag.
5. **Nothing for the child to chase.**
   - The player shows the child only the exercise picture: no sphere, no area art, no confetti.
   - Cover art is monoline and muted, not saturated stickers.
6. **WCAG 2.1 AA.**
   - Text ≥ 4.5:1, large text and UI marks ≥ 3:1. The values are verified in §1.4.
   - Touch targets ≥ 44 px.
   - Both themes are covered, from 375 to 1440 px.
7. **Privacy is visible.**
   - "Vidíte len vy a vaša logopédka" on Pokrok.
   - Three privacy tiles on Profil.
   - Voice recording is **off by default**.

---

## 1. Tokens

### 1.1 Ground, ink and action

| token | light | dark | use |
|---|---|---|---|
| `--paper` | `#FAFAF8` | `#0E131D` | page ground (the landing's surface) |
| `--paper-2` | `#F0EEE8` | `#1A2130` | wells, tracks, segmented bg, waiting dots |
| `--card` | `#FFFFFF` | `#151B27` | cards |
| `--ink` | `#191813` | `#EEECE6` | text and display (landing ink) |
| `--ink-2` | `#57544B` | `#B4B8C2` | body |
| `--ink-3` | `#67645A` | `#969CAB` | captions, kickers |
| `--rule` | `#E9E6DE` | `#252D3D` | hairlines |
| `--rule-strong` | `#D6D1C5` | `#343E52` | outline buttons, switch off |
| `--accent` | `#23649F` | `#8CC0EA` | **the one action colour** = app-icon blue = current `tokens.css` (no churn) |
| `--accent-press` | `#1D5587` | `#A3CDF0` | pressed |
| `--accent-tint` | `#E4EDF5` | `#18293F` | today in week strip, link wells, initials avatar |
| `--on-accent` | `#FFFFFF` | `#0C1322` | text on accent |
| `--brand-deep` | `#23407A` | `#A9C1EE` | landing deep blue: initials, rare display accents. **Never on buttons** |
| `--brand` | `#345EAC` | `#7D9EDB` | sphere dots, kicker dash |
| `--spark` | `#F4C25A` | same | amber bulb of the icon. Decoration only (seed, synapses, avatar spark), never text |
| `--cream` | `#FBFAF6` | `#F2EFE6` | icon children |
| `--danger` | `#9B2F2F` | `#F0A3A3` | "Vymazať údaje" only |

### 1.2 Tiers (unchanged from the current system)

| tier | glyph | tint L / ink L / mark L | tint D / ink D / mark D |
|---|---|---|---|
| Silná | filled disc | `#E2EBE2` / `#38634A` / `#4B8A70` | `#182A25` / `#A3CBAE` / `#6FB597` |
| Čiastočná | half disc + ring | `#F2E9D3` / `#73551A` / `#A07224` | `#2B2516` / `#DCC184` / `#C99A4A` |
| Potrebuje oporu | ring | `#E8E5F2` / `#544C8A` / `#7B78B6` | `#22213B` / `#BBB5E6` / `#928FD6` |

### 1.3 Area palette: the 5 conversation areas

Bind it with the class `.a-<key>` on any container. Children read `--a-tint`, `--a-ink` and `--a-mark`.

| key | area (cv ids) | icon | light tint / ink / mark | dark tint / ink / mark |
|---|---|---|---|---|
| `stories` | Príbehy (1, 6, 7, 9, 16) | open book | `#F5E6DC` / `#874127` / `#C7724B` | `#2C211B` / `#EFBD9F` / `#D98C66` |
| `logic` | Logika (2, 8, 13, 14, 15, 19) | sorting shapes | `#DCEBE8` / `#1F5F5A` / `#3F8C84` | `#142826` / `#96D2C8` / `#5FB0A6` |
| `feelings` | Pocity (3, 10, 12, 17) | heart | `#F5E3E6` / `#893A50` / `#C06A82` | `#2D1C22` / `#EEADBF` / `#D27F97` |
| `sounds` | Hlásky a slová (4, 11, 18) | bubble + sound bars | `#E1EAF5` / `#2B5586` / `#5B87BE` | `#17233A` / `#ABC7EE` / `#7BA3DA` |
| `thinking` | Premýšľanie (5, 20) | bulb | `#E9EBD9` / `#4F591D` / `#8C9843` | `#22251A` / `#CDD494` / `#A6B25C` |

Rules:
- Area colour is **identity, never action**. A filled button is never in an area colour.
- `--a-ink` is the only area colour used for text.
- `--a-mark` is for non-text marks only: map nodes, dots, cover fill touches.

### 1.3b The 7 legacy therapist domains

Plan items keep their own icon and take the colour family of the closest area. Resolved values are below. The same `.a-<fam>` class applies.

| domain key | label (sk) | icon | family | tint / ink / mark (light) | tint / ink / mark (dark) |
|---|---|---|---|---|---|
| `articulation` | Výslovnosť | lips | sounds | `#E1EAF5` / `#2B5586` / `#5B87BE` | `#17233A` / `#ABC7EE` / `#7BA3DA` |
| `phonemic_awareness` | Hlásky | sound wave | sounds | same as above | same as above |
| `vocabulary` | Slovná zásoba | "Aa" letters | sounds | same as above | same as above |
| `narrative` | Rozprávanie | open book | stories | `#F5E6DC` / `#874127` / `#C7724B` | `#2C211B` / `#EFBD9F` / `#D98C66` |
| `attention` | Pozornosť | target | logic | `#DCEBE8` / `#1F5F5A` / `#3F8C84` | `#142826` / `#96D2C8` / `#5FB0A6` |
| `working_memory` | Pamäť | 2×2 cards | logic | same as above | same as above |
| `guided` | Sprevádzané | route | thinking | `#E9EBD9` / `#4F591D` / `#8C9843` | `#22251A` / `#CDD494` / `#A6B25C` |

### 1.4 Verified contrast (WCAG 2.1)

- **Text on the ground**
  - `--ink-3` on `--paper`: 5.66 (light) / 6.76 (dark)
  - `--ink-3` on `--paper-2`: 5.10 (light)
  - `--accent` on `--paper`: 5.92 (light) / 9.60 (dark)
- **Button text:** `--on-accent` on `--accent` 6.19 / 9.58
- **Area ink on area tint:** 6.01–6.30 (light) / 8.74–9.97 (dark)
- **Area ink on card:** ≥ 7.39
- **Area mark on card** (non-text, ≥ 3 required): 3.14–3.97 (light) / 5.93–7.51 (dark)
- **Tier ink on tier tint:** 5.64–6.09 (light) / 8.06–8.71 (dark)
- **Danger:** 7.07 / 9.27
- **Onboarding bubble text:** 13.8
- **White on the icon blue:** 6.19

### 1.5 Shape, depth and space

- **Radii:**
  - tag/kicker 6
  - tile 12 (small tile 10)
  - control 16
  - card 20
  - hero 24
  - cover 28
  - pill 999
  - Exercise cover inside a card: 16, with the inset picture at 10.
- **Elevation (light):**
  - `--sh-1` = `0 1px 2px rgba(25,24,19,.04), 0 10px 28px -18px rgba(25,24,19,.22)` (cards)
  - `--sh-2` = `… 0 30px 60px -34px rgba(25,24,19,.34)` (hero, Povedzte)
  - `--sh-print` = `0 1px 2px rgba(25,24,19,.08), 0 18px 30px -16px rgba(25,24,19,.35)` (print stacks)
  - `--sh-cta` = `0 14px 30px -14px rgba(35,100,159,.6)` (primary button only)
  - `--ring` = `0 0 0 1px rgba(25,24,19,.06)` (quiet tiles)
- **Elevation (dark):** no drop shadows. Every elevation becomes a 1 px ring `#222A3A`. Prints get a ring plus one soft dark shadow.
- **Spacing:** 4-pt grid.
  - Steps 4 · 8 · 12 · 14 · 16 · 18 · 22 · 24 · 28 · 32 · 44 · 64.
  - Mobile side margin 20 (onboarding 24).
  - Section gap 44 on mobile, 64 on desktop. Card padding 20–22 on mobile, 26–28 on desktop.

---

## 2. Type

Both faces are already shipped in `styles/ds/fonts`. Fraunces is variable (opsz, wght); Inter is variable. Instrument Sans stays on the landing page only. Use `font-optical-sizing: auto` and `text-wrap: balance` on display text.

| role | class | font | mobile → desktop size / line height | weight | tracking |
|---|---|---|---|---|---|
| Display XXL | `.d-xxl` | Fraunces | 56 → 88 / 1.0 | 360 | −0.03em |
| Display XL | `.d-xl` | Fraunces | 40 → 56 / 1.04 (onboarding 35 → 64) | 360 | −0.026em |
| Display L | `.d-l` | Fraunces | 36 → 44 / 1.08 | 380 | −0.022em |
| Display M | `.d-m` | Fraunces | 27 → 30 / 1.14 | 380 | −0.018em |
| Display S | `.d-s` | Fraunces | 21 → 24 / 1.2 | 420 | −0.01em |
| Read | `.read` | Fraunces | 20–23 → 27–28 / 1.28–1.36 | 400 | −0.005em |
| Numeral | `.num` | Fraunces | 26–42 / 1 | 340 | −0.03em |
| Title | `.t-title` | Inter | 17 / 1.35 | 600 | −0.01em |
| Card title | `.t-card` | Inter | 15.5 / 1.3 (max 2 lines, clamped) | 600 | −0.01em |
| Body | `.t-body` | Inter | 16 / 1.55 | 400 | 0 |
| Small | `.t-small` | Inter | 14 / 1.45 | 400 | 0 |
| Caption | `.t-cap` | Inter | 13 / 1.4 | 400 | 0 |
| Label | `.h-label` | Inter | 13 / 1.4 | 600 | 0 |
| Kicker | `.kicker` | Inter | 12 / 16, uppercase | 500 | +0.14em, preceded by a 24 × 2 `--brand` dash at 55 % |

**Where Fraunces goes:**
- page titles and greetings ("Dobrý večer, Jana.", "Spolu ste prešli osem rozhovorov.", "Rozhovor, nie test.")
- what the parent reads aloud (question, Povedzte)
- the therapist's quote
- counts
- author surnames in source chips

**Inter** is all UI. The `.read` sizes scale with the Profil text-size setting (×0.9 / ×1 / ×1.15).

### Text-reduction rules
- On tab screens (Cvičenia, Pokrok, Správy, Profil), no visible paragraph is longer than **2 lines at 390 px**. A lede is one sentence.
- Every list item on Detail and O metóde (steps, pillars, before-you-start, facts) is **1 line at 390 px**, with a maximum of about 40 characters.
- Facts become tiles with a Fraunces numeral plus a one-word unit ("6–8 rokov", "8–12 minút", "8 otázok"), never a sentence.
- Research is shown as author + year chips. Full citations live only behind "Všetkých 13 zdrojov".
- Every paragraph longer than 2 lines goes into a collapsible card ("Prečo to funguje", "Príklady odpovedí a prečo"), closed by default.
- If a picture can say it (cover, print stack, pictogram tile, map), drop the sentence.

---

## 3. Layout grids

| | mobile (container < 900) | desktop (container ≥ 900) |
|---|---|---|
| Shell | top bar 56 (mark + child chip), content, sticky 4-tab bar with 90 % paper and a 14 px blur | 256 px **full-height sticky rail** (rule drawn on the shell, so it never "ends"), content max 1200, padding 44/56 |
| Rail | n/a | brand · 4 nav items (44 h, r12, active = card + `--accent` icon) · a foot with the **O metóde card** ("13 vedeckých zdrojov", mini sphere) + a flat child switcher |
| Columns | 1 column, 20 margin, horizontal snap shelves for collections | Home: hero 1.5fr + therapist 1fr. Chapters: 190 label column + 4-col grid. Pokrok: 1.3fr + 1fr. Detail: 1.1fr + 1fr. Player: 1.08fr + 1fr. Profil: 1fr + 1fr |
| Sub-pages | Detail and Player: no tab bar, sticky bottom dock with the primary button | Detail: CTA directly under the fact tiles (above the fold at 900 px) |

Breakpoint behaviour is driven by container width, not viewport. The app's web view (≤ 430) always gets the mobile layout.

---

## 4. Components (anatomy · states)

**Buttons**
- `.btn` (primary): h 54, pill, `--accent` with `--on-accent` text, `--sh-cta`.
  - States: pressed = scale .98 + `--accent-press` (90 ms); disabled = `--paper-2` bg with `--ink-3` text and no shadow; focus = 3 px `--accent` outline at 2 px offset.
  - `.block` on mobile. Auto width (padding 34–40) on desktop.
- `.btn-2`: h 44, 1 px `--rule-strong`, `--ink` text. The icon-only version is 44 × 44.
- `.ib`: 44 round icon button, `--ink-2`.

**Chips and tags**
- `.chip`: h 34, card with a rule border. `.on` = ink fill. `.chip.area` = area-ink text + 8 px mark dot.
- `.tag`: h 26, area tint with area ink, icon 14.
- `.srcchip`: author (Fraunces 14 / 450) + year (Inter 13) on `--paper-2`, r10. Always surname + year: "Whitehurst 1988", "Wood a kol. 1976", "Vygotskij 1978", "Flavell 1979", "WWC 2007", "EEF 2021". Only sources from `content/exercises/conversation/about.*.json` may be cited.

**Exercise card `.xcard`**
- Anatomy: card r20, 8 px padding · cover 4:3 r16 · body (title clamped to 2 lines, rows reserved so all cards in a row share height · meta "format · minutes").
- States: rest / hover = `--sh-2` / pressed = scale .98 / focus ring.
- **No tried / done badge.**

**Cover `.cover`**
- Always the area tint.
  - **pic:** the conversation's own illustration, inset 9 px, r10, 1 px ink ring at 10 %. Applies to cv 6, 9, 13, 15, 18, 19.
  - **gen:** a dot field (11 px grid, mark at 42 %, radial mask from top-left) + a sphere sliver in `--a-mark` (position from `n % 5`, see `SLIVERS`) + a **cover mark** (monoline 48-grid drawing, 46 % of width, centred, `--a-ink` stroke 1.45, one fill touch in `--a-mark` at 30 %).
- Each conversation has its own mark (ASSETS.md §B), so no two covers are alike.
- In dark mode, pictures get `filter: brightness(.88) saturate(.92)` and fill touches go to 35 %.

**Print stack `.prints`**
- 3 of the exercise's own pictures, 70 % width, white 6 px mat, r12, `--sh-print`.
- Rotations −6°, +5°, −1.5° with small x offsets. Static.
- Used on the home hero, the detail cover and the onboarding product card (single print). Only for conversations that have pictures; otherwise use the generated cover at a larger size.

**Hero "Pokračovať"**
- Art panel (area tint + dot field fading from bottom-right + print stack) · area tag + state caption · Fraunces title · 8-segment position line (`.prog`: on = `--a-mark`, current = 40 % mix, rest = `--paper-2`) · caption "Otázka 3 z 8 · asi 6 minút" · the screen's one `.btn`.
- Mobile: art on top. Desktop: art left, 2 columns.
- Empty variant (nothing in progress): "Na dnes odporúčame" with the same anatomy.

**Therapist card**
- Initials avatar (Fraunces, `--brand-deep` on `--accent-tint`) · name · "Plán" link · one Fraunces quote, maximum 2 lines · plan tiles.
- Plan tile: area tile with the domain icon + title + "domain · minutes".
- Done = a check plus the day ("Dnes") in `--ink-3`, the title dimmed to `--ink-2`, no ratio, no badge.
- Mobile shows a 156 px horizontal shelf. Desktop shows stacked rows.

**Area chapter (catalogue)**
- Mobile: header row (small area tile + Fraunces S name + count pill in area tint) + snap shelf of cards at 62 % width.
- Desktop: a sticky 190 px label column (tile, name, count) + a 4-column grid. **No full-width tinted banners.** The cards carry the colour.

**Detail**
- Back link · print-stack cover (area tint, dot field, "6 obrázkov" pill) · 6 thumbnails (desktop) · tag + format · Fraunces XL title · 1-sentence lede.
- **3 fact tiles**: icon in area ink, Fraunces numeral, one-word unit.
- Primary button + "Môžete kedykoľvek prerušiť a pokračovať neskôr." caption.
- Skill chips (≤ 22 characters each).
- "Pred začiatkom" as 3 pictogram tiles with 1-line labels.
- "Prečo to funguje" collapsible card with 1–2 lines and author chips.
- Mobile: the button sits in the sticky dock at the bottom. Desktop: directly under the facts.

**Player** (the most important screen)
- **Top bar.**
  - Mobile: ✕ · "Otázka 3 z 8" over the segment line · Aa.
  - Desktop: one 76 px bar with ✕ (ringed) · title · area tag · segment line (max 520) · "Otázka 3 z 8" · Aa.
- **Picture for the child.**
  - Mobile: an area-tint frame across the full content width, the picture at 74 % width (≥ half the screen), and a 36 px expand button that opens the picture full screen in one tap. Caption "Obrázok 2 z 6 · ukážte dieťaťu" + pager dots.
  - Desktop: **full-height left pane** in the area tint, the picture on a white mat at maximum 560 wide, and the caption in area ink.
- **Read block.** Eyebrow "Prečítajte nahlas" (speaker icon, Inter caps, `--ink-3`), then the question in Fraunces `.read`.
- **Tier control `.seg`.** Label "Odpoveď dieťaťa".
  - 3 equal segments, each with its glyph above the label, minimum height 58.
  - Selected = card fill, `--sh-1`, 1.5 px `--ink-3` inset ring and 600 weight.
  - **Neutral, not tinted by tier.**
- **Povedzte card `.say`.**
  - Anatomy: white raised card (`--sh-2`, r22) with a 3 px `--accent` edge on the left · kicker "Povedzte" in accent · on the right the `.lvl` tag (tier glyph + "Malá nápoveda" / "Rozvinúť" / "Pochváliť a ísť ďalej") on `--paper-2` · the sentence in Fraunces 23 → 28.
  - The card **keeps its colour for all tiers**. Only the tag text and glyph change, as a 180 ms cross-fade.
- **Examples.** A single collapsed row "Príklady odpovedí a prečo" (info icon + chevron). Open = an inline list of example answers with their tier glyph and the "prečo" line.
  - No "+1", counters or points.
- **Dock.** Outline back (54 round) + `.btn` "Ďalšia otázka →".
  - Desktop: right-aligned.
  - At 1440 × 900 everything fits without scrolling.
- **States.**
  - Before a tier is chosen: the Povedzte card shows a quiet placeholder ("Ťuknite, čomu sa odpoveď podobala.") in `--ink-3`, and the button is disabled.
  - Last question: the button becomes "Dokončiť".
  - Wrap-up screen: brand panel art + "Spolu ste prešli X rozhovorov" + one button. The conversation's sphere dot lights once (§9).

**Pokrok**
- **Header.** Kicker · Fraunces L title in words ("osem rozhovorov") · 1-line lede · static sphere with **one lit dot per finished conversation in its area mark**. Sphere is 150 on mobile (beside the title, never under the top bar) and 240 on desktop.
- **Map card.** 5 rows (area icon + name in area ink, then nodes):
  - `done` = filled `--a-mark` disc with a white check
  - `half` = half fill + 2 px ring
  - `todo` = a **faint 9 px seed dot** (mark 30 % on `--paper-2`): no border, no dashed box
  - Lit neighbours are joined by a 2 px area hairline at 55 %. The legend reads "Vyskúšané · Rozpracované · Ešte nie".
- **Week card.** 7 soft columns (64 h, r12, `--paper-2`), one area dot per session.
  - Today: accent ring + accent-tint. Future days: 45 % paper-2, no border.
  - Caption "Aj jeden rozhovor do týždňa má zmysel." **No counter and no "v rade".**
- **Answers card.** **3 equal tiles**, each with the tier tint, glyph, Fraunces count, label in tier ink, and (on desktop) a one-word gloss: "celá odpoveď" · "na dobrej ceste" · "pozvánka pomôcť".
  - Note: "Úroveň opisuje odpoveď, nie dieťa. Žiadna nie je horšia."
  - Long form on O metóde: „Potrebuje oporu" je pozvánka pomôcť, nie neúspech.
- **History.** Area tile + title + "day · minutes" + chevron. **No per-session tier bars.**
- **Footer:** lock icon + "Vidíte len vy a vaša logopédka."
- Desktop: map left (spans 2 rows, rows spaced evenly), week + answers right, history full width in 2 columns.

**Empty Pokrok**
- Faint sphere (50 %) with a single amber **seed** (`--spark` + 2 halo rings) · Fraunces "Prvý rozhovor vás čaká." · 1-line lede · a strong-tint pill "Bez bodov a bez známok." · the recommended conversation card · one `.btn` · a quiet **outline preview of all 20 map stops** (rings in area mark at 32 %, no labels to tick).

**O metóde**
- Hero: sphere with static synapses · Fraunces XXL "Rozhovor, nie test." · 1-line lede · stat strip (13 vedeckých zdrojov · 5 overených metód · EÚ).
- 4 steps as 72/92 px pictogram tiles joined by a hairline: vertical on mobile, horizontal on desktop.
- 3 tier cards (equal size).
- Method pillars: area tile + title + 1 line + author chips.
- Link "Všetkých 13 zdrojov".

**Profil**
- Child card: icon-geometry avatar 72/88, Fraunces name, age, "8 rozhovorov spolu" + "Pozrieť pokrok" link, and a faint sphere corner.
- Therapist card: initials, name, "Logopédka · prepojení od …", last message bubble, "Napísať" and "Plán" outline buttons.
- **3 privacy tiles** on strong-tint (globe "Údaje v EÚ", child "Len krstné meno", trash "Vymazanie kedykoľvek"), each with a one-line gloss.
- Settings card:
  - Vzhľad and Veľkosť textu are segmented controls.
  - Jazyk opens a page.
  - "Nahrávať odpovede" is a toggle, **off by default**, with the caption "Vypnuté. Len pre vás a logopédku."
- O metóde link row.
- Account box (outline): Odhlásiť sa, and Vymazať údaje dieťaťa in `--danger`, which always needs a confirm sheet.
- Disclaimer line.
- Desktop: 2 columns (child, therapist, privacy | settings, method, account).

**Onboarding (step 1 of 3)**
- **Brand panel.** The icon blue as a radial field (`#3A7FBD → #23649F → #1D5587`), with the art from `ref/brand-panel.svg`: the static white sphere, the icon's two cream children, the amber bulb and an amber synapse cluster rising from the bulb rays.
- Two Fraunces-italic question bubbles: "Prečo si to myslíš?" and "Ako to vieš?".
- **Real product cards float on the panel:**
  - Mobile: the "Povedzte" quote card overlaps the panel's bottom edge by 58 px.
  - Desktop: also the "Čo sem nepatrí?" card with its print.
- Copy: kicker · Fraunces headline (35 → 64) · 1-sentence lede · stat strip (20 rozhovorov · 10 min na večer · 13 vedeckých zdrojov) · author chips (desktop) · `.btn` "Pokračovať" · step pills "1 z 3" · "Údaje v EÚ · len krstné meno".
- Desktop: panel left (r32, 20 px inset, full height), copy right, "Prihlásiť sa" top-right.

---

## 5. Icons

- **Grid and stroke:** 24 grid, 1.6 stroke (1.4 at 30 px, 1.25 at ≥ 44 px), round caps and joins, `currentColor`, no fills.
  - One small filled accent is allowed: a dot, a tier glyph or a 18 % tint.
- **Sizes:** 15 / 18 / 22 / 30 / 44.
- **Area icon tile:** a 44 (or 36 small) r12 square in `--a-tint` with the icon in `--a-ink`. It replaces exercise numbers everywhere.
- **Set:**
  - Area icons: book, shapes, heart, sounds, bulb.
  - Domain icons: lips, wave, letters, target, cards, route.
  - UI icons: grid, path, chat, user, star, clock, child, image, qbubble, check, chevrons, arrows, x, info, lock, globe, contrast, textsize, mic, logout, trash, people, phone, speaker, edit, plan, send, sliders.
- Sources are in `src/parts.mjs` (`ICONS`).

## 6. Illustration rules (summary; the full guide is ASSETS.md)

- **Three families only:**
  1. The existing flat exercise pictures. Reused as-is, always framed on an area tint or as a print, never full-bleed edge to edge.
  2. **Monoline cover marks and spots** in area ink with one fill touch.
  3. **Brand compositions** built only from app-icon geometry plus the sphere.
- **Never:** faces with features, hair styles, mascots, emoji, stock photos, saturated sticker colours on the catalogue, gradients on drawings (the only gradients are the sphere glow and the brand field), text inside SVG.
- The sphere is the Fibonacci dot sphere from `components/landing/Orb.tsx`, pre-rendered static (`sphereInner()` in `src/parts.mjs`).
  - Where it appears: onboarding, wrap-up, Pokrok header (lit dots), empty states (amber seed), O metóde hero (synapses), the rail card, the profile card corner, and cover slivers.
  - **Never in the player.**

## 7. Dark theme

- Same structure and token swap only (§1). No shadows: every elevation is a 1 px ring.
- Pictures are dimmed. The print mat goes to `#E9E6DD`.
- Area tints become deep low-chroma versions. Area marks and inks get lighter.
- The brand panel stays the icon blue in both themes.
- Verified shots: `home-dark-*`, `player-dark-*`, `progress-dark-*`.

## 8. Accessibility notes

- **Tier control:** `role="radiogroup"`, each option a `role="radio"` with its full label. The glyph is decorative.
- **Map nodes:** each has an accessible name ("Mačiatko na strome, vyskúšané").
- **Week columns:** each reads its sessions as text ("Streda: 2 rozhovory").
- **Cover marks** are `aria-hidden`. The card title is the name.
- The expand-picture button is labelled "Zobraziť obrázok na celú obrazovku".
- Minimum target 44 × 44. The dock buttons are 54.
- The text-size setting scales `.read` and body text. Layout must survive ×1.15 at 375 px; tier labels may wrap to 2 lines.

## 9. Motion (parent-triggered only)

| trigger | what | duration / easing |
|---|---|---|
| press | scale .98 + press colour | 90 ms |
| tier chosen | Povedzte **text and tag cross-fade** (no colour change, no movement) | 180 ms ease-out |
| next question | content fades (no slide); position segment fills | 180 ms / 320 ms `cubic-bezier(.16,1,.3,1)` |
| examples open | height reveal | 260 ms |
| wrap-up | that conversation's sphere dot lights once (amber → area mark) | 600 ms, once |
| Pokrok after a new conversation | the new map node fills once | 600 ms, once |
| sheet / full-screen picture | rise + fade | 260 ms |

Under `prefers-reduced-motion: reduce`, everything is instant. There are no infinite animations anywhere in the product.

## 10. Copy conventions (sk)

- Address the parent with "vy". The child's name appears only on Pokrok and Profil.
- Counts in words in display titles ("osem rozhovorov"), digits in tiles.
- Never: "skóre", "body", "úspešnosť", "%", "séria", "v rade", "level", "odznak".
- Tier names are fixed: Silná · Čiastočná · Potrebuje oporu.
