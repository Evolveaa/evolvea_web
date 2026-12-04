# Design system (web)

Port of `evolvea_app/src/components` — the APIs follow `evolvea_app/docs/COMPONENTS.md` —
plus the web additions of `design/DESIGN-WEB.md`. Specs: `evolvea_app/design/DESIGN.md`,
`design/DESIGN-WEB.md`. Plan: `docs/REDESIGN.md` §4. Gallery: `/ds-gallery` (temporary).

## Using it

```tsx
// a layout
import DsRoot from "@/components/ds/DsRoot";      // server only, not in the barrel
import { dsViewport } from "@/components/ds";
export const viewport = dsViewport;
export default function Layout({ children }) {
  return <DsRoot>{children}</DsRoot>;               // keep `import "@/styles/app.css"` above it while legacy screens need it
}
```

- `DsRoot` renders `<div class="ev">` (tokens, fonts, text scale from the `ev_text_scale` cookie),
  `#ev-app` (inert while a modal is open), `#ev-portal` (sheets/dialogs) and **the one toast host**.
  Do not mount another `<Toasts/>`; call `showToast()` (it survives a `router.replace` into another layout).
- All DS CSS is scoped to `.ev` (`:where(.ev)`); screen CSS goes in `styles/ds/screens/<x>.css`, nested in
  `:where(.ev) { … }`, imported by the page/component. Run `node scripts/check-css-collisions.mjs`.
- Strings: `useTranslations("ev")`. The `ev` namespace = `evolvea_app/content/ui.*.json` (+ de), nested;
  leaf/parent clashes renamed to `<key>Label` (`settings.themeLabel`, `home.agePillLabel`, …);
  `count.*` and `progress.stat.sessions` are ICU plurals taking `n`; `tier.*.short` added.

## Renamed classes (legacy collisions, REDESIGN §4.3)

`btn → ds-btn`, `icon-btn → ds-icon-btn`, `chip → ds-chip`, `num → ds-num`, `row-item → ds-row-item`,
`sr-only → visually-hidden`, `.shell-tab.is-active → [aria-current="page"]`. Use `buttonClass()` for a
custom element styled as a button.

## Differences from COMPONENTS.md

- `Button`: `href` renders `next/link` (internal) or `<a>`; sizes add `compact` (44) and `xs` (36);
  `busy` (aria-busy, ignores clicks). Server components may render it with `href` / `type="submit"`.
- `Row`: `href` → `next/link`; new `avatar` (identity row, 40px column, divider 68); `prefetch`.
- `SettingsRow`: `link` (accent label + soft value + chevron, a group's closing link row), `dot`
  (unread), `type="submit"` (inside a server-action form), static row when no handler.
- `Tag`: `tone="inverse"` (main triage reason), `icon`. `TierGlyph` adds size 14.
  `TierLegend` defaults to the short names. `countTiers` is re-exported from `lib/conversation/session`.
- `PlayerTopBar`: `aside` (`null` = empty, default = text-size control) and `closeLabel`.
- `ConfirmDialog`: `busy`; `body` may be any node.
- `TextSizeControl` reads/writes the DsRoot text scale (cookie), no store. `TextSizePreview` = the
  Fraunces preview line. `useModal` / `isModalOpen` / `useModalOpen` (reactive) / `usePresence` / `useIsClient`.

## Additions

| Component | Notes |
|---|---|
| `AppNav` | `tabs` ({href,label,icon,activeFor?,badge?,badgeLabel?}), `width` column / split (parent, 988 at ≥1280) / wide (therapist 1120), `aside` (rail footer, tablet header end, end of content on phones), `brandSub`, `bareOn` (path prefixes without nav). Skip link + `<main id="main">` included. `NavIdentity`, `NavAction` build the aside. |
| `Avatar` | initial disc 24/32/40/56; skips titles ("Mgr."). |
| `StatStrip`, `KeyValueList`, `DayHeader` | DESIGN §6.24, DESIGN-WEB §2.12, §2.7. |
| `TextField`, `TextArea`, `SelectField` | label, `optional`, `hint`, `error` (aria-invalid + described-by), `size="sm"`, `icon`, `variant="code"`. Pass `id` when needed (`#email`, `#password`). |
| `Checkbox`, `Switch`, `RadioCards`, `Segmented`, `Stepper`, `FieldError` | native inputs, work with `FormData`. `Switch` in a row: `control={(id) => <Switch labelledBy={id} …/>}`. |
| `Skeleton`, `SkeletonRows`, `ScreenSkeleton`, `PlayerSkeleton` | static blocks, no shimmer. |
| `ThemeSetting`, `LanguageSetting` | settings rows + sheets for Profil (inside `<Group list>`). |
| `dsViewport` | theme colour + `viewport-fit=cover`. |
| Icons | `chat user users library mail coin handshake calendar play plus minus edit logout send search tick chevron-up eye copy print` added. |

Fonts: self-hosted variable Inter + Fraunces (`styles/ds/fonts`, OFL) via `next/font/local`
(`app/fonts.ts`) — the root layout's Google faces share the family names, so a second Google
instance would lose `opsz` and the 650 weight.
