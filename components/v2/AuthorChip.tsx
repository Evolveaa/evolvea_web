import type { ReactNode } from "react";

/**
 * Source chip: author surname in Fraunces + year ("Whitehurst 1988", "Wood a kol. 1976"). Only sources
 * from `content/exercises/conversation/about.*.json` may be cited. `note` adds a short gloss after the year.
 */
export function AuthorChip({ author, year, note }: { author: string; year: ReactNode; note?: ReactNode }) {
  return (
    <span className="v2-src">
      <b>{author}</b>
      {year}
      {note != null && <> · {note}</>}
    </span>
  );
}

export function AuthorChips({ items, className }: { items: readonly { author: string; year: ReactNode; note?: ReactNode }[]; className?: string }) {
  return (
    <div className={["v2-authors", className].filter(Boolean).join(" ")}>
      {items.map((s) => (
        <AuthorChip key={`${s.author}${s.year}`} {...s} />
      ))}
    </div>
  );
}
