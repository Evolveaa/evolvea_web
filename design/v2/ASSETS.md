# Evolvea · Design v2 — artwork list and illustration style guide

This brief is for one or several illustrators. Every item must look as if one hand drew it.

**Reference SVGs**, treat them as the spec when in doubt:
- `ref/cover-cv17-rozbity-hrncek.svg`: cover mark style (family B)
- `ref/brand-panel.svg`: brand composition style (family C)
- `ref/avatar-child.svg`: avatar style (family D)

`ref/refs-preview.png` shows all three side by side. The mockup (`mockup.html`) already uses the in-code versions of the 14 cover marks (`src/parts.mjs` → `GLYPHS`). Treat those as **sketch-level placeholders** that the illustrator redraws to the guide below.

---

## 1. The four families (and nothing else)

| family | what | look | where |
|---|---|---|---|
| **A · Exercise pictures** | existing flat scenes in `public/illustrations/cv/*.svg` | flat shapes, cream ground, soft drop ellipse | player (for the child), detail, print stacks, 6 covers |
| **B · Monoline marks and spots** | one object per idea, line drawing | area-ink line 1.45 / 48, one fill touch | catalogue covers, area spots, empty states, method steps |
| **C · Brand compositions** | app-icon geometry + static dot sphere | icon blue field, cream figures, amber bulb and synapses | onboarding, wrap-up, sign-in, splash, store screenshots |
| **D · Avatars** | icon-figure head and shoulders in a circle | flat, faceless | Profil, rail, child switcher, therapist fallback |

Families A and B never mix inside one frame. Family C never appears inside the player.

---

## 2. Global rules (all families)

- **No faces.** No eyes, mouths, noses, cheeks or eyebrows. Figures are head circle + body only, as in the icon. No hair styles, except the existing icon's single side-tuft on the right figure.
- **No text** inside SVGs (the UI sets it). No numbers, letters or flags. The one exception is family A's existing sk/en variants.
- **No gradients** in drawings. Gradients are allowed only in the brand field (C) and the sphere glow.
- **No mascots, emoji, stars, confetti, trophies, medals, checkmarks-as-reward or sparkle bursts.** A single 4-point spark is allowed only as an idea marker, at most one per drawing.
- **Nothing that invites a child to tap or collect:** no glow, no bounce poses, no saturated primaries on the catalogue.
- **Files:** optimised SVG, `viewBox` only (no width/height), no embedded raster, no `<style>`, no IDs that can collide (prefix with the asset name), ≤ 6 KB per family-B file.
- **Colour:** family B and avatar fields use **tokens, not hex**. Deliver with `stroke="currentColor"` for lines and `class="f"` for the fill touch. The UI sets `color: var(--a-ink)` and `.f { fill: var(--a-mark); fill-opacity: .3 }`, so dark mode works with no extra files.

---

## 3. Family B · monoline marks and spots — the style guide

- **Canvas.** Marks use 48 × 48 with a 4 px safe margin (live area 40 × 40). Spots use 160 × 120 with a 10 px margin.
- **Line.**
  - Stroke 1.45 at 48 (2.4 at 80 px display), round caps, round joins.
  - One weight per drawing. Draw strokes only; never outline a shape to fake weight.
- **Geometry.**
  - Build from circles, rounded rectangles (r 3–5 at 48) and simple Béziers. Corners are always rounded.
  - Perspective is flat-frontal or ¾ only. Avoid crossing lines where possible.
- **Fill touch.**
  - **Exactly one** closed shape filled with the area mark at 30 % (`class="f"`), sitting under the line it belongs to.
  - It marks the *idea* of the conversation: the broken mug's body, the lit wedge of the pie, the lens of the magnifier.
- **Detail budget.** 3–9 strokes. If the mark is not readable at 56 px, remove detail. Never add it.
- **Small motion cues** (a crack, an × for "broken", a "?" for a riddle) use the same stroke and are at most 25 % of the mark's size.
- **Composition on the cover** (the UI builds this, so do not draw it): area tint ground, a dot field fading from the top-left, a sphere sliver in the area mark, and the mark centred at 46 % of the width.
- **Tone.** Calm, adult, objects rather than characters. The mark should read like a museum pictogram, not a sticker.

### B1 · Cover marks: one per conversation (20)

Six conversations already have family-A pictures as covers. Their marks are still needed for map nodes, history rows and small surfaces.

| cv | title | area | mark (object, the idea in the fill touch) | status |
|---|---|---|---|---|
| 01 | Mačiatko na strome | Príbehy | round tree crown (fill) + trunk + branch, small cat sitting on the branch end | placeholder in code |
| 02 | Záhada zmiznutých keksíkov | Logika | cookie jar (fill: cookies inside) + magnifier, 2 crumbs | placeholder |
| 03 | Nové dievča v škole | Pocity | school backpack front, pocket (fill), one small 4-point spark | placeholder |
| 04 | Slovná hra: rýmy a slabiky | Hlásky a slová | two syllable blocks (second filled) joined by a rhyme arc | placeholder |
| 05 | Nakoľko si si istý? | Premýšľanie | semicircle certainty gauge, needle, left wedge filled, small "?" | placeholder |
| 06 | Stratený balón | Príbehy | balloon (fill) with string drifting off a hand-less stick | to draw |
| 07 | Pokazený bicykel | Príbehy | bicycle side view, rear wheel filled, dotted chain, small × | placeholder |
| 08 | Čí je dáždnik? | Logika | scalloped umbrella (canopy filled) + "?" | placeholder |
| 09 | Záhada v záhrade | Príbehy | sunflower over a garden bed, flower head filled | to draw |
| 10 | Problém so spravodlivým delením | Pocity | pie in 3 slices, one slice filled, small triangle shard | placeholder |
| 11 | Hláskoví detektívi | Hlásky a slová | speech bubble with sound bars + magnifier (lens filled) | placeholder |
| 12 | Dve kamarátky, ktoré sa nezhodli | Pocity | two offset speech bubbles facing each other, the second filled | placeholder |
| 13 | Sušienky, ktoré sa nepodarili | Logika | baking tray with 3 cookies, one cookie filled, a small wisp | to draw |
| 14 | Hádanka o počasí | Logika | sun (filled) behind a cloud, 2 rain ticks | placeholder |
| 15 | Čo sem nepatrí? | Logika | 2×2 grid of shapes, one cell filled and offset | to draw |
| 16 | Časová schránka | Príbehy | lidded box + clock (filled) | placeholder |
| 17 | Rozbitý hrnček | Pocity | mug with crack (body filled), shard, base line | **reference** (`ref/`) |
| 18 | Stavitelia slov | Hlásky a slová | 3 stacked blocks, middle filled | to draw |
| 19 | Mapa k pokladu | Logika | folded map with dotted route, × at end, one panel filled | to draw |
| 20 | Naplánuj, urob, zhodnoť | Premýšľanie | clipboard with 2 ticks and an open dot, clip filled | placeholder |

### B2 · Area spots (5): larger scene marks for area headers, empty filters and the Správy empty state

160 × 120. Same line and one fill touch, up to 14 strokes, built from 2–3 objects.

| area | spot |
|---|---|
| Príbehy | open book with two pages turning and a crescent bookmark (fill: left page) |
| Logika | 4 sorting shapes on a shelf, one lifted (fill: lifted shape) |
| Pocity | two cups side by side, steam curls touching (fill: one cup) |
| Hlásky a slová | 3 syllable blocks under a sound wave arc (fill: middle block) |
| Premýšľanie | bulb over a short winding path with 3 stops (fill: bulb glass) |

### B3 · Method and how-to pictograms (7)

48 × 48, stroke 1.5. The one fill touch uses `--accent-tint` with `--accent` lines. The tier step uses the 3 tier marks.
- Prečítajte (book + sound arcs)
- Spýtajte sa (bubble + "?")
- Ťuknite (ear + 3 tier glyphs)
- Povedzte (bubble with 2 lines)
- Sadnite si vedľa seba (two figures from the icon, as line)
- Obrázky ukážte dieťaťu (phone with a picture)
- Otázky čítajte nahlas (speaker)

The first four exist in code (`src/screens.mjs` → `method()`). Redraw them to the guide.

### B4 · Empty and system states (6)

160 × 120, family B with no figures:
- **Správy prázdne:** two bubbles, one empty (fill)
- **Plán prázdny:** clipboard with no ticks (fill: clip)
- **Offline:** cloud with a gap (fill: cloud)
- **Chyba načítania:** a torn page corner (fill: page)
- **Hľadanie bez výsledku:** magnifier over an empty grid (fill: lens)
- **Účet vymazaný:** an open box, empty (fill: inside)

---

## 4. Family C · brand compositions — the style guide

- **Geometry.** Use only the app icon (`evolvea_app/assets/icon.svg`):
  - two cream children `#FBFAF6`: head circles r 90/85, rounded bodies, the right figure's single tuft
  - amber bulb `#F4C25A` with 3 rays
  - Never redraw them: scale and place the original paths.
- **Field.** Radial `#3A7FBD → #23649F (62 %) → #1D5587`, centred at 50 % / 48 %.
- **Sphere.** Static Fibonacci dot sphere (the `sphereInner()` algorithm, N 380–520, rScale 1.5–1.7), white, dot opacity 0.08–0.70 by depth.
- **Synapses.** 7–9 amber nodes (r 7–9 at 1024) joined by 3.4 px amber lines at 75 % opacity. They always grow **out of the bulb's rays**: the idea lights the network.
- **Ground.** One soft ellipse under the figures, `#0F3C66` at 35 %.
- **Speech bubbles.** HTML, not SVG: Fraunces italic on `#FFFEFA`, with one sharp corner pointing to the figures.
- **Deliverables:**
  - **C1 Onboarding panel.** Done: `ref/brand-panel.svg`.
  - **C2 Wrap-up.** Same composition. The figures sit closer, the bulb is lit, and one sphere dot in the conversation's area mark is ringed. Static; the dot lights once in code.
  - **C3 Sign-in / splash.** Sphere + bulb only, no figures.
  - **C4 Store screenshots backdrop.** Field + sphere, no figures.
  - **C5 Therapist-invite card.** Figures + one extra cream adult silhouette (head r 100, body wider), drawn in the same geometry language.

## 5. Family D · avatars — the style guide

- **Construction.** A 100 × 100 circle clip. The field is a colour token. One cream child from the icon geometry: head circle r 17 at (50, 45), body arc from y 69. The amber spark (r 6 + 3 rays) sits top-right inside the circle.
- **Variants (6 for child profiles):** fields are icon blue `#23649F`, then the 5 area **inks**. The spark stays amber. The tuft is optional and comes only from the icon.
- **Never:** faces, skin tones, hair colours, clothes, accessories. The avatar is a token, not a portrait.
- **Therapist:** an initials avatar in the UI (Fraunces). The illustrated fallback is the adult silhouette from C5 on `--accent-tint`.
- **Reference:** `ref/avatar-child.svg`.

---

## 6. Family A · existing exercise pictures (reuse rules)

- Keep them as they are. Show them only:
  - on an area-tint frame (inset 9–16 px, r 10–22), or
  - as a print on a white 6 px mat, tilted −6°…+5°.
- In dark mode the UI applies `filter: brightness(.88) saturate(.92)` and a `#E9E6DD` mat.
- For new exercises, follow the same flat-scene language: cream `#F4F2EC` ground, flat shapes, a soft drop ellipse, no outlines, muted naturals. It is the only family the child looks at.

---

## 7. Acceptance checklist (per file)

- [ ] Right canvas, safe margin kept, `viewBox` only
- [ ] Family B: `currentColor` strokes, one `class="f"` fill, 1.45 stroke, round caps and joins, 3–9 strokes
- [ ] Readable at 56 px (cover in a 160 px card) and at 24 px (map node)
- [ ] No face, text, gradient, mascot or reward symbol
- [ ] Looks right on all 5 area tints and in dark mode (check with the mockup's `?t=dark`)
- [ ] ≤ 6 KB (B), ≤ 40 KB (C)
