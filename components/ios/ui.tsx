import type { ReactNode, SVGProps } from "react";

/**
 * Small building blocks of the app UI (styles/ios.css): SF-Symbols-style inline icons on a 24 grid, the answer mark,
 * the area square and the status circle. Pure and server-compatible (no hooks).
 */

type P = { size?: number; strokeWidth?: number; className?: string };
type Stroke = Omit<SVGProps<SVGSVGElement>, "children">;

function stroke(d: ReactNode, size: number, sw: number, className?: string, extra?: Stroke) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...extra}
    >
      {d}
    </svg>
  );
}
function fill(d: ReactNode, size: number, className?: string) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      {d}
    </svg>
  );
}

export const Ic = {
  chevR: ({ size = 14 }: P) => (
    <svg width={(size * 8) / 14} height={size} viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1.5 1.5L6.5 7l-5 5.5" />
    </svg>
  ),
  search: ({ size = 48 }: P) => stroke(<><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></>, size, 1.4),
  /** arrow.up.right: a row that leaves the app (the browser, the mail app) */
  external: ({ size = 13 }: P) => stroke(<path d="M8 6h10v10M18 6L6 18" />, size, 2.4),
  eye: ({ size = 22 }: P) => stroke(<><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" /><circle cx="12" cy="12" r="3.2" /></>, size, 1.7),
  eyeOff: ({ size = 22 }: P) => stroke(<><path d="M9.9 5.7A10 10 0 0112 5.5c6.4 0 10 6.5 10 6.5a17 17 0 01-3.2 3.9M6.3 7.3A16.6 16.6 0 002 12s3.6 6.5 10 6.5c1.5 0 2.9-.4 4.1-.9" /><path d="M9.9 9.9a3.2 3.2 0 004.2 4.2M3 3l18 18" /></>, size, 1.7),
  chevL: () => (
    <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2L2 10l8 8" />
    </svg>
  ),
  x: ({ size = 13 }: P) => stroke(<path d="M6 6l12 12M18 6L6 18" />, size, 3),
  check: ({ size = 14, strokeWidth = 3 }: P) => stroke(<path d="M5 12.5l4.6 4.6L19 7.6" />, size, strokeWidth),
  mic: ({ size = 14 }: P) => stroke(<><rect x="9" y="2.8" width="6" height="11.4" rx="3" /><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21" /></>, size, 2),
  book: ({ size = 17 }: P) => stroke(<path d="M12 6.6C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.6zM12 6.6v12.9" />, size, 1.9),
  photo: ({ size = 17 }: P) => stroke(<><rect x="3" y="4.5" width="18" height="15" rx="3" /><circle cx="8.5" cy="9.5" r="1.6" /><path d="M21 15.5l-5-4.5-8.5 8.5" /></>, size, 1.9),
  speaker: ({ size = 14 }: P) => stroke(<><path d="M4 9.3v5.4h3.4l4.6 4V5.3l-4.6 4z" /><path d="M15.5 9a4.2 4.2 0 010 6M18.2 6.3a8 8 0 010 11.4" /></>, size, 2),
  quote: ({ size = 14 }: P) => fill(<path d="M5 3.5h14A2.5 2.5 0 0121.5 6v9a2.5 2.5 0 01-2.5 2.5h-7.2L7 21.2c-.5.4-1.2 0-1.2-.6v-3.1H5A2.5 2.5 0 012.5 15V6A2.5 2.5 0 015 3.5z" />, size),
  expand: ({ size = 15 }: P) => stroke(<path d="M14 4h6v6M10 20H4v-6M20 4l-6 6M4 20l6-6" />, size, 2.2),
  people: ({ size = 22 }: P) => stroke(<><circle cx="9" cy="8" r="3.2" /><path d="M3 19.5c.6-3.3 2.9-5 6-5s5.4 1.7 6 5" /><circle cx="17" cy="8.8" r="2.6" /><path d="M17.2 14.3c2.2.1 3.6 1.5 4 4" /></>, size, 1.8),
  phone: ({ size = 22 }: P) => stroke(<><rect x="6.5" y="2.5" width="11" height="19" rx="2.6" /><path d="M10.5 18.5h3" /></>, size, 1.8),
  clock: ({ size = 22 }: P) => stroke(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5.2l3.4 2" /></>, size, 1.8),
  chart: ({ size = 48 }: P) => stroke(<><rect x="3.6" y="12.5" width="3.8" height="8" rx="1.1" /><rect x="10.1" y="8" width="3.8" height="12.5" rx="1.1" /><rect x="16.6" y="3.5" width="3.8" height="17" rx="1.1" /></>, size, 1.4),
  lock: ({ size = 22 }: P) => stroke(<><rect x="5" y="10.5" width="14" height="10" rx="2.6" /><path d="M8.2 10.5V8a3.8 3.8 0 017.6 0v2.5" /></>, size, 1.8),
  list: ({ size = 22 }: P) => stroke(<><path d="M9 6.5h11M9 12h11M9 17.5h11" /><circle cx="4.6" cy="6.5" r=".9" fill="currentColor" /><circle cx="4.6" cy="12" r=".9" fill="currentColor" /><circle cx="4.6" cy="17.5" r=".9" fill="currentColor" /></>, size, 1.9),
  tabTalk: ({ on }: { on: boolean }) =>
    on
      ? fill(<><path d="M3.5 4h10A2.5 2.5 0 0116 6.5v5a2.5 2.5 0 01-2.5 2.5H8.2l-3.4 2.7c-.5.4-1.1 0-1.1-.6V14H3.5A2.5 2.5 0 011 11.5v-5A2.5 2.5 0 013.5 4z" /><path d="M17.5 8.2h3A2.5 2.5 0 0123 10.7v5a2.5 2.5 0 01-2.5 2.5h-.3v2.1c0 .6-.6.9-1.1.6l-3.3-2.7h-4.1A2.5 2.5 0 019.3 16v-.4h4.2a4 4 0 004-4z" /></>, 26)
      : stroke(<><path d="M3.5 4.5h10a2 2 0 012 2v5a2 2 0 01-2 2H8.2L4.8 16.2v-2.7H3.5a2 2 0 01-2-2v-5a2 2 0 012-2z" /><path d="M18 8.7h2.5a2 2 0 012 2v5a2 2 0 01-2 2h-.8v2.6l-3.3-2.6h-3.9a2 2 0 01-2-2" /></>, 26, 1.7),
  tabChart: ({ on }: { on: boolean }) =>
    on
      ? fill(<><rect x="3" y="12" width="4.6" height="9" rx="1.4" /><rect x="9.7" y="7.5" width="4.6" height="13.5" rx="1.4" /><rect x="16.4" y="3" width="4.6" height="18" rx="1.4" /></>, 26)
      : stroke(<><rect x="3.6" y="12.5" width="3.8" height="8" rx="1.1" /><rect x="10.1" y="8" width="3.8" height="12.5" rx="1.1" /><rect x="16.6" y="3.5" width="3.8" height="17" rx="1.1" /></>, 26, 1.7),
  tabPerson: ({ on }: { on: boolean }) =>
    on
      ? fill(<path fillRule="evenodd" d="M12 1.8a10.2 10.2 0 110 20.4 10.2 10.2 0 010-20.4zm0 4.4a3.6 3.6 0 100 7.2 3.6 3.6 0 000-7.2zm0 9.2c-2.8 0-5 1.2-6.2 3a8.4 8.4 0 0012.4 0c-1.2-1.8-3.4-3-6.2-3z" />, 26)
      : stroke(<><circle cx="12" cy="12" r="9.6" /><circle cx="12" cy="9.8" r="3.4" /><path d="M5.9 18.6c1.4-2.2 3.6-3.4 6.1-3.4s4.7 1.2 6.1 3.4" /></>, 26, 1.7),
};

/** The activity indicator inside a busy button: spins, and says what is going on to screen readers. */
export function Spinner({ label }: { label: string }) {
  return (
    <>
      <span className="ap-spin" aria-hidden="true" />
      <span className="ap-vh" role="status">
        {label}
      </span>
    </>
  );
}

export type AreaKind = "stories" | "logic" | "feelings" | "sounds" | "thinking";
const GLYPH: Record<AreaKind, (s: number) => ReactNode> = {
  stories: (s) => fill(<><path d="M2.8 5.6c3.1-1 6.3-.7 8.5 1.1v12.8c-2.3-1.5-5.4-1.8-8.5-1z" /><path d="M21.2 5.6c-3.1-1-6.3-.7-8.5 1.1v12.8c2.3-1.5 5.4-1.8 8.5-1z" /></>, s),
  logic: (s) => fill(<path d="M10 3.5a2.5 2.5 0 015 0V5h4a1 1 0 011 1v4h-1.5a2.5 2.5 0 000 5H20v4a1 1 0 01-1 1h-4v-1.5a2.5 2.5 0 00-5 0V20H6a1 1 0 01-1-1v-4h1.5a2.5 2.5 0 000-5H5V6a1 1 0 011-1h4z" />, s),
  feelings: (s) => fill(<path d="M12 20.6c-.3 0-.6-.1-.8-.3C8.6 18.3 3 14.3 3 9.4 3 6.6 5.1 4.4 7.8 4.4c1.8 0 3.3 1 4.2 2.4.9-1.4 2.4-2.4 4.2-2.4 2.7 0 4.8 2.2 4.8 5 0 4.9-5.6 8.9-8.2 10.9-.2.2-.5.3-.8.3z" />, s),
  sounds: (s) => stroke(<path d="M4 10.5v3M8 7v10M12 3.8v16.4M16 7.8v8.4M20 10v4" />, s, 2.4),
  thinking: (s) => (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 2.6a6.6 6.6 0 00-4 11.9c.6.5 1 1.2 1 2v.8h6v-.8c0-.8.4-1.5 1-2a6.6 6.6 0 00-4-11.9z" />
      <path d="M9.4 19.6h5.2M10.4 21.9h3.2" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  ),
};
const GLYPH_SIZE = { 30: 19, 44: 26, 60: 36 } as const;

/** The conversation's area as a small coloured square with a white glyph (the only place the area colours appear). */
export function AreaSquare({ area, size = 30 }: { area: AreaKind; size?: 30 | 44 | 60 }) {
  return (
    <span className={`ap-area ap-area--${size} ap-area--${area}`} aria-hidden="true">
      {GLYPH[area](GLYPH_SIZE[size])}
    </span>
  );
}

export type TierKey = "strong" | "partial" | "needs";
/** Answer mark: the shape alone carries the tier (filled, half, ring); never colour only. */
export function Mark({ tier, small }: { tier: TierKey; small?: boolean }) {
  return <span className={`ap-mark ap-mark--${tier}${small ? " ap-mark--sm" : ""}`} aria-hidden="true" />;
}

/** Trailing "done" tag of a list row: a small green check and a word. A status, never a control: rows that are
 *  not done carry nothing, so nothing in the list looks like a checkbox the parent could tick. */
export function DoneTag({ label }: { label: string }) {
  return (
    <span className="ap-donetag">
      <Ic.check size={14} strokeWidth={3} />
      {label}
    </span>
  );
}

export function Chevron() {
  return (
    <span className="ap-chev" aria-hidden="true">
      <Ic.chevR />
    </span>
  );
}

/** Trailing mark of a row that leaves the app (instead of the push chevron). */
export function External() {
  return (
    <span className="ap-chev" aria-hidden="true">
      <Ic.external />
    </span>
  );
}

/** Round initial on an accent tint (the child switcher, Profil). */
export function Initial({ name, xl }: { name: string; xl?: boolean }) {
  return (
    <span className={`ap-avatar${xl ? " ap-avatar--xl" : ""}`} aria-hidden="true">
      {(name.trim().charAt(0) || "?").toLocaleUpperCase()}
    </span>
  );
}
