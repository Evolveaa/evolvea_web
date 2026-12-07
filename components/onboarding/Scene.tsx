/**
 * The one picture of onboarding: a parent and a child on a sofa with an open book between them, in the same monoline
 * style as every icon of the app (area ink strokes on the area tint, one soft fill touch in the area mark). Static,
 * decorative (`aria-hidden`); the colours are the stories tokens, so light and dark both follow the theme.
 */
export function OnboardingScene({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 480 360" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
      <rect width="480" height="360" fill="var(--stories-tint)" />
      <g fill="none" stroke="var(--stories-ink)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        {/* sofa back, then the two figures sit in front of it (filled with the ground so the back line does not cross them) */}
        <path d="M84 262v-52a34 34 0 0 1 34-34h244a34 34 0 0 1 34 34v52" />
        <path d="M146 262c0-46 20-72 50-72s50 26 50 72z" fill="var(--stories-tint)" />
        <circle cx="196" cy="152" r="27" fill="var(--stories-tint)" />
        <path d="M278 262c0-36 14-56 40-56s40 20 40 56z" fill="var(--stories-tint)" />
        <circle cx="318" cy="176" r="21" fill="var(--stories-tint)" />
        {/* the arms reach to the book */}
        <path d="M236 214c14 4 22 14 24 28" />
        <path d="M296 224c-12 4-18 12-20 20" />
        {/* seat and the two arm rests in front */}
        <rect x="64" y="256" width="352" height="58" rx="22" fill="var(--stories-tint)" />
        <path d="M64 270v-22a14 14 0 0 1 28 0v22M388 270v-22a14 14 0 0 1 28 0v22" />
        {/* open book between them */}
        <path d="M222 272l38-9 38 9v-34l-38-9-38 9z" fill="var(--stories-mark)" fillOpacity="0.3" />
        <path d="M260 229v34" />
        {/* talking: a speech bubble */}
        <path d="M352 56h64a16 16 0 0 1 16 16v26a16 16 0 0 1-16 16h-30l-16 15v-15h-18a16 16 0 0 1-16-16V72a16 16 0 0 1 16-16z" />
      </g>
      <g fill="var(--stories-ink)">
        <circle cx="372" cy="86" r="4.4" />
        <circle cx="390" cy="86" r="4.4" />
        <circle cx="408" cy="86" r="4.4" />
      </g>
    </svg>
  );
}
