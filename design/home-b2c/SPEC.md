# Evolvea — nový homepage „/“ pre rodičov (B2C) · SPEC

Mockup: `index.html` (samostatný, fonty a SVG vložené ako data URI).
Zdroj: `tools/src.html` → `node tools/build.mjs` → `index.html`. Screenshoty: `node tools/shot.mjs <prefix>` → `shots/`.
URL prepínače mockupu: `?static=1` (bez animácií), `?state=step2|success|error|typo|rate`, `&age=8&ints=logic,feelings`, `?filter=8`, `?fail=rate|net` (simulácia chyby API).

Súčasný homepage pre logopédov sa **bez zmeny** presúva na `/pre-logopedov` (zmeniť `canonical` a OG URL v jeho `metadata`).

---

## 1. Anatómia stránky (zhora nadol)

| # | Sekcia | Kotva | Kicker (čas večera) | Obsah | Komponent |
|---|---|---|---|---|---|
| 0 | Header | — | — | ikona + „Evolvea“; desktop: Ako vyzerá večer · Rozhovory · Výskum · **Pre logopédov** · **Prihlásiť sa** · pill „Chcem skorý prístup“ (fokus na e-mail v hero). Mobil: len **Pre logopédov** + **Prihlásiť sa** (overené pri 375 px). | `SiteHeader` (nový, štýl ako header logopédov) |
| 1 | Hero | `#top` | `19:30 · Pre rodičov detí od 6 do 12 rokov` | H1 „Večer, keď sa / vaše dieťa / **rozhovorí.**“ (3. riadok modrý), lead (2 riadky), 3 overiteľné „checks“, **waitlist karta** (len e-mail). Vpravo guľa + živá karta večera. | `Orb`, `WaitlistCard`, `LiveEveningCard` |
| 2 | Ako vyzerá večer | `#vecer` | `19:30 – 19:45` | 4 číslované kroky 01–04 (z `about.howItWorks`), každý s mini obrazovkou aplikácie (cv-01, otázka 2). Pod tým riadok „19:45 · Hotovo“ + „Telefón držíte vy“. Mobil: horizontálny swipe so scroll-snap + bodky. | `EveningSteps` |
| 3 | Skúste si to | `#ukazka` | `19:36` | Interaktívna karta cv-15 „Čo sem nepatrí?“ s ilustráciou `ex15-1.svg`: návštevník ťukne Silná / Čiastočná / Potrebuje oporu, zobrazí sa skutočná odpoveď, veta „Povedzte“ (Fraunces) a „prečo“. Legenda + princíp len od 980 px. | `TryTierCard` |
| 4 | Rozhovory | `#oblasti` | `19:45 · Zajtra iný rozhovor` | Filter veku (Všetky, 6–12) → „Pre 8-ročné dieťa: **14** rozhovorov“. 5 oblastí s ilustráciami, počet „X z Y“, nevhodné oblasti stlmené, názvy všetkých 20 rozhovorov ako čipy (vhodné zvýraznené). | `AreasGrid` (dáta z `catalog.json`/cv-NN) |
| 5 | Prečo to funguje | `#vyskum` | `19:50` | 5 pilierov z `about.sk.json.pillars`: veľká karta Dialogické čítanie (animovaný cyklus), 4 karty s mini diagramom + citačné čipy, rozbaľovací zoznam **všetkých 13 zdrojov**, **disclaimer #1** (nenahrádza logopéda ani psychológa). | `ResearchBento` |
| 6 | 168 | — | — | „168 hodín má týždeň dieťaťa“, mriežka 24×7, 7 jantárových večerov o 19:00, 3 princípy (01–03) z `about.principles`. | `Dots168` (variant) |
| 7 | Čo dostanete | `#pre-koho` | `19:55` | 6 dlaždíc (vek, vety, platformy, logopéd kódom, súkromie, žiadne známky) + odkaz „Evolvea pre logopédov →“. | statické |
| 8 | FAQ | `#otazky` | `19:58` | 6 otázok (čas, logopéd, ticho dieťaťa, **údaje o dieťati — doslova z about.sk.json**, termín/cena „nezverejňujeme“, e-mail). | `<details>` |
| 9 | Záverečná pozvánka | `#pozvanka` | `20:00 · Dobrú noc` | Tmavá **#191813** ako „kontakt“ logopédov, biela ozvena gule (jantárové synapsie), H2 „Prvé večery sa *ešte chystajú.*“, 3 výhody, waitlist karta s **náhľadom pozvánky** (sivá, rozsvieti sa po prihlásení). | `AuthOrb`/`Orb variant="night"`, `WaitlistCard variant="closing"` |
| 10 | Footer | — | — | rovnaký tmavý footer + **disclaimer #2**; „Vytvorené s láskou pre naše deti.“ (už je na stránke logopédov). | |

Pravidlo textu: každý odsek ≤ 2 riadky pri danej šírke; vizuál nesie význam (karty, mini obrazovky, diagramy).

## 2. Komponenty v Next.js

Nové súbory (návrh): `app/page.tsx` (B2C), `app/pre-logopedov/page.tsx` (presunutý pôvodný obsah 1:1), `components/landing/parents/*`, `app/api/waitlist/route.ts`, `app/api/waitlist/confirm/route.ts`, `app/ochrana-sukromia/page.tsx`.

| Komponent | Typ | Props / poznámka |
|---|---|---|
| `Orb` (existujúci) | client | **Rozšíriť o props** namiesto nového komponentu: `ink="#345EAC"`, `warm="#E9A93A"` (farba výboja/impulzu, doteraz modrá), `words={[…]}`, `warmDots` (spodná predná časť gule jemne jantárová), `variant="hero"|"night"`. Nové: slová sa spúšťajú len z bodov s `z>0.25` a do 30 % polomeru od stredu, popis sa kreslí **nad** bodom (nie radiálne von) → nikdy nevisí mimo gule. Metóda `burst()` cez `ref` (volá sa pri úspechu). |
| `AuthOrb` (existujúci) | client | Pre tmavú sekciu; ak nemá props pre slová/jantár, použiť `Orb variant="night"` (ink `#F5F3EC`, warm `#F4C25A`, opacity .6). |
| `LiveDemoCard` → `LiveEveningCard` | client | Rovnaká mechanika (IO štart, hover/focus pauza = WCAG 2.2.2, statický režim pri reduced-motion), nový obsah a fázy: otázka → písanie odpovede → rozsvieti sa úroveň → „Povedzte“ → ďalšia výmena. Hlavička **„Profil · 7 r.“** (nikdy meno dieťaťa). Na rozdiel od originálu sa zobrazuje aj na mobile (pod waitlist kartou), bez rotácie. Dáta: `EXCHANGES` nižšie. |
| `Dots168` (existujúci) | client | Prop `mode="parents"`: bez „hodiny v ambulancii“, 7 jantárových bodiek v stĺpci 19:00. |
| `LandingFx` (existujúci) | client | Bez zmeny (`[data-line]`, `[data-r]`, `[data-count]`). Pozor: počítadlo waitlistu používa `data-wl-count`, **nie** `data-count`, inak by ho LandingFx animoval. |
| `WaitlistCard` | client | `source: "hero" | "closing"`, `variant`. Stavový automat zdieľaný cez React context `WaitlistProvider` (obe karty prepnú do úspechu naraz). |
| `EveningSteps`, `TryTierCard`, `AreasGrid`, `ResearchBento` | server + malé client ostrovy | Obsah z `content/exercises/conversation/*` (nie natvrdo). |

### Dáta pre živé karty (skutočný obsah, overené proti cv-NN.json)
- cv-01 „Mačiatko na strome“ (6–8, 10–15 min), q2 *Prečo mačiatko vybehlo na strom?* → strong „Lebo tam lietal motýľ a mačiatko ho chcelo chytiť.“ → next „Áno! Mačiatko uvidelo…“
- cv-18 „Stavitelia slov“ (7–9, 8–12 min), q1 (skrátený úvod „Pozri sa na prvý obrázok.“) → partial „Ehm… vodo… vodopád?“ → next „Presne tak, vodopád. Pomôžem ti počuť…“
- cv-03 „Nové dievča v škole“ (7–9, 10–15 min), q2 → needs „Neviem.“ → next „Opýtam sa inak. Keď bola Maja nová, hrala sa hneď s kamarátmi?“
- Kroky 01–04: cv-01 stimulus + q2 partial.
- Interaktívna karta: cv-15 q1, odpovede strong #1, partial #1, needs #2 a ich `next`; „prečo“ = skrátené `why`.
Profil 7 r. sedí na vekové rozpätie všetkých použitých rozhovorov.

## 3. Tokeny

Rovnaké ako `styles/landing.css` + doplnky:
```
--bg #FAFAF8  --ink #191813  --soft #57544B  --muted #6E6B60  --line #E6E3DA  --line2 #D8D4C9  --hair #F0EEE7
--acc #23407A (CTA, H1 3. riadok)  --blue #345EAC (guľa, odpoveď dieťaťa, kicker linka)
--amber #F4C25A / #E9A93A (žiarovka z ikony: výboje gule, 7 večerov, pozvánka)  --amber-ink #8A5A0B  --badge-bg #FBF1DA
--night #191813 (záver + footer)  --night-soft #A8A499  --night-mute #8C8A7E  --paper #F5F3EC
úrovne (z aplikácie): strong #e2ebe2/#38634a/#4b8a70 · partial #f2e9d3/#73551a/#a07224 · needs #e8e5f2/#544c8a/#7b78b6
oblasti: Príbehy #345EAC · Logika #4b8a70 · Pocity #d0574b · Hlásky a slová #E9A93A · Premýšľanie #7b78b6
ticket: linear-gradient(135deg,#27498A,#1E386B)
--ease cubic-bezier(.16,1,.3,1)
```
Typografia: Instrument Sans 400/500 cez `next/font` (už v repozitári, latin + latin-ext). **Fraunces** (opsz, 350–400) len pre „hovorené“ vety (otázka, odpoveď dieťaťa, Povedzte) — rovnako ako v aplikácii; pridať cez `next/font/google` `Fraunces({ subsets:['latin','latin-ext'], axes:['opsz'] })` → self-hosted, žiadne volanie na Google CDN.
H1 `clamp(2.7rem, 6.2vw, 5rem)`, lh 1.02, ls −0.037em · H2 `clamp(2rem, 4.2vw, 3.3rem)` · kicker 12.5px / .16em / uppercase / linka 26×2 px · rádiusy: karty 20 px, mini obrazovky 22 px, pill 999 px.

## 4. Pohyb (všetko rešpektuje `prefers-reduced-motion`)
- Hero: riadky H1 sa vysunú (LandingFx), bloky fade+rise 24 px, 75 ms stagger.
- Guľa: rotácia, synapsie s jantárovým impulzom, slová = skutočné typy otázok („Prečo?“, „Ako to vieš?“, „Nakoľko si si istý?“…). Ťah = otáčanie, ťuk = výboj. Pauza mimo viewportu / skrytý tab.
- Teplá žiara za guľou nabehne po 350 ms; **pri úspechu** sa na 2,6 s zosilní + `burst()`.
- Živá karta: ~30 ms/znak, 4,2 s držanie, pauza pri hover/focus.
- Úspech: žiarovka sa rozsvieti, cez ticket prebehne lesk (sheen), 7 bodiek Po–Ne sa rozsvieti postupne (160 ms).
- Cyklus dialogického čítania: bežiaca prerušovaná čiara + bodka (SVG `animateMotion`).
- 168: bodky sa rozsvietia pri scrolle, 7 večerov jemne pulzuje.
- Reduced motion: všetko okamžite v konečnom stave; živá karta ukáže prvú výmenu celú; žiadne cyklenie.
- Vypustené z kandidátov: lampa na šnúre a plávajúce hodiny pri scrolle (časy zostali len v kickeroch).

## 5. Responzívne pravidlá
- **≥ 980 px**: hero 2 stĺpce (1.1fr / 1fr). Guľa absolútne vpravo hore (`clamp(330px,44vw,640px)`), živá karta pod ňou (padding-top ~22vw), mierne natočená −1.4°. Overené: CTA pri 1440×900 na y 656–699, pri 1366×768 celé nad zlomom.
- **< 980 px**: jeden stĺpec; guľa ako rohový akcent vpravo hore za H1 (`main{overflow-x:clip}` — bez toho guľa pretiekla na 432 px), živá karta hneď pod waitlist kartou (produkt do 1 swipe).
- **≤ 520 px**: e-mail a tlačidlo pod sebou (tlačidlo na plnú šírku, 48 px výška), výhody v 3 úzkych stĺpcoch, úrovne bez podtitulkov. Overené pri **375×812**: CTA na y 596–643 (nad zlomom), žiadne horizontálne pretečenie.
- Kroky: ≥ 900 px 4 stĺpce; pod tým horizontálny scroll-snap (karta 80 %, max 330 px), indikátor bodiek, „Potiahnite →“.
- Oblasti: 1 → 2 → 6-stĺpcová mriežka (Príbehy a Logika po 3, ostatné po 2). Filter veku pri ≤ 560 px ako 8-stĺpcová mriežka v jednom riadku.
- Ťukacie plochy ≥ 40 px (čipy veku 36–40 px výšky, tlačidlá 44–48 px).

## 6. Formulár (správanie)

### Kroky
1. **E-mail** (jediné povinné pole) → „Chcem skorý prístup“. `type=email`, `inputmode=email`, `autocomplete=email`, `autocapitalize=off`, `spellcheck=false`, label pre čítačky, `aria-describedby` na súhlas.
2. **Nepovinný krok 2** v tej istej karte: „Ste na zozname. Ešte dve otázky…“ — vek 6–12 (single-select, `aria-pressed`), záujmy (multi-select): Príbehy, Logika, Pocity, Hlásky a slová, Premýšľanie, Prepojenie s logopédom. **Uložiť** (PATCH) / **Preskočiť**. Fokus sa presunie na prvý čip.
3. **Úspech** (obe karty naraz, hero dostane fokus `tabindex=-1`): pozvánka „Prvé večery“ s ikonou aplikácie a kickerom SKORÝ PRÍSTUP, maskovaný e-mail (`ja•••@gmail.com`), „Profil · 8 r.“, max. 2 záujmy + „+N“, personalizovaná veta, 7 večerov. Potom 3 kroky (potvrďte e-mail · ozveme sa medzi prvými · pomôžete vyladiť) a zdieľanie.

Druhá karta (ak sa prihlási v hero) prejde do úspechu hneď po kroku 1 a po uložení kroku 2 sa doplní.

### Personalizovaná veta (počítať zo `catalog.json`, nie natvrdo)
`count(age) = #rozhovorov kde ageMin ≤ age ≤ ageMax`. Aktuálne: 6→5, 7→10, 8→14, 9→14, 10→10, 11→5, 12→3.
„Pre {age}-ročné dieťa je pripravených **N rozhovorov**.“ (N 2–4: „sú pripravené N rozhovory“). Bez veku: „V aplikácii čaká **20 rozhovorov** v 5 oblastiach.“

### Validácia a chyby (inline pod poľom, `role=alert`, červený rámik, `aria-invalid`)
- prázdne: „Napíšte, prosím, váš e-mail.“
- zlý formát (`x@y.z`, bez medzier): „Tento e-mail nevyzerá celkom správne. Skontrolujte ho, prosím.“
- preklep domény (gmial.com, gmail.co, azet.com…): „Mysleli ste **jana@gmail.com**? Ak nie, odošlite znova.“ (druhé odoslanie prejde)
- 429: „Priveľa pokusov za krátky čas. Skúste to, prosím, o minútu.“
- sieť / 5xx: „Nepodarilo sa odoslať. Skontrolujte pripojenie a skúste to znova.“ (text v poli zostáva)
- počas odosielania: tlačidlo `aria-busy`, spinner, „Pridávame…“, dvojklik ignorovaný.
- **Duplicitný e-mail**: server odpovie **rovnako ako pri novej adrese** (200 s pôvodným `ref`), UI ukáže bežný úspech. Nepotvrdený e-mail → znovu pošle potvrdenie (max 1× za 10 min). Nikdy neprezradiť, že adresa už je na zozname (ochrana pred zisťovaním e-mailov).

### API
`POST /api/waitlist` `{ email, source:'hero'|'closing', ref?:string /* z ?od= */, locale:'sk', consentVersion:'2026-12' , hp:'' }`
→ `200 { token, ref }` (token = nepriehľadný, na PATCH kroku 2; ref = vlastný zdieľací kód).
`PATCH /api/waitlist/:token` `{ childAge?:6..12, interests?:string[] }`.
`GET /api/waitlist/confirm?t=…` → double opt-in, presmeruje na `/?potvrdene=1` (malý toast „E-mail potvrdený. Ďakujeme.“).
`GET /api/waitlist/count` → `{ count }` **len ak `count ≥ WAITLIST_COUNT_THRESHOLD`** (env, nastaví vlastník), inak `204`.
Ochrana: honeypot pole `hp`, rate-limit 5/min/IP a 3/h/e-mail, normalizácia e-mailu (trim, lowercase), Turnstile až keby prišiel spam (nie CAPTCHA od začiatku). Zápis cez server route so service key; tabuľka má RLS bez verejného prístupu.

### Počítadlo
V markupe je `hidden` a `data-wl-count data-threshold`. Zobrazí sa iba, keď API vráti skutočné číslo nad prahom: „● Na zozname je už 1 240 rodín.“ (formát `toLocaleString('sk')`). Nikdy odhad, zaokrúhľovanie nahor ani „falošný štart“.

### Zdieľanie
Viditeľný odkaz `evolvea.sk/?od={ref}` + Kopírovať (→ „Skopírované“), WhatsApp (`wa.me/?text=`), E-mail (`mailto:`), Zdieľať… (Web Share API, inak skryté). `ref` = náhodný 6-znakový kód, **nie** odvodený od e-mailu. Pri návšteve s `?od=` sa kód uloží iba do odoslaného formulára (žiadna cookie).

## 7. Údaje na uloženie (tabuľka `waitlist`)
`id uuid` · `email citext unique` · `status pending|confirmed|unsubscribed` · `created_at` · `confirmed_at` · `confirm_token_hash` · `source` · `ref_code unique` · `referred_by_code null` · `child_age smallint null (6–12)` · `interests text[] null` (stories, logic, feelings, sounds, thinking, slp) · `locale` · `consent_text_version` · `consent_at` · `ip_hash` (krátkodobo, kvôli rate-limitu; zmazať po 30 dňoch) · `user_agent` **neukladať**.
Žiadne meno dieťaťa, žiadny dátum narodenia — len vek, a to nepovinne. Mazanie: odhlásenie = `unsubscribed` + anonymizácia po 30 dňoch; po spustení nepotvrdené záznamy zmazať po 90 dňoch.

## 8. Súkromie — čo musí pokryť `/ochrana-sukromia` (zatiaľ neexistuje, pred spustením nutné)
- prevádzkovateľ a kontakt (info@evolvea.sk), účel: pozvánka, správy o spustení, občasná krátka otázka na názor (presne podľa súhlasu pri formulári), právny základ (súhlas, odvolateľný jedným klikom),
- spracúvané údaje (e-mail, nepovinne vek dieťaťa a záujmy, zdieľací kód a kto koho pozval), doba uchovania, sprostredkovatelia (e-mailová služba, hosting/DB v EÚ),
- double opt-in, odhlásenie, práva dotknutej osoby, kontakt na ÚOOÚ SR,
- samostatná časť o aplikácii — doslova z `about.sk.json.privacy` (krstné meno, rok narodenia, avatar; servery v EÚ; vidíte len vy a prepojený logopéd; trvalé vymazanie v Profile; hlas len s výslovným súhlasom).
- verzia textu súhlasu sa ukladá (`consent_text_version`).

## 9. Poctivosť — kontrolný zoznam (dodržané)
Žiadne posudky, počty používateľov, hodnotenia, logá partnerov/médií, ceny, zľavy ani dátumy. Výskum iba z `about.sk.json` (13 zdrojov). Počty rozhovorov a vekové rozpätia vypočítané z cv-NN. Disclaimer „nenahrádza logopéda ani psychológa“ 2× (pri výskume, vo footri) + vo FAQ. „Profil · 7 r.“ len v UI ukážky; o uložených údajoch hovoríme doslova podľa about.sk.json.

**Vlastník potvrdí pred spustením:** sľub skorého prístupu („ozveme sa najprv vám“), double opt-in, „Len to podstatné“ / žiadny spam, občasné otázky na názor (súhlas ich menuje), „Web · iPhone · Android“ pri štarte, odkaz s `?od=` (inak zdieľať len `evolvea.sk`), ilustrácie Pocity a Premýšľanie (v mockupe nakreslené v štýle `public/illustrations/cv`, v repozitári pre tieto oblasti ilustrácia ešte nie je).
