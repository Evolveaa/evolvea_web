/**
 * DESIGN-WEB §2.2 avatar disc: circle, --fill, the first letter of the name in
 * --soft 600 (never italic). Sizes 24 (pill), 32 (table, rail), 40 (rows),
 * 56 (profile / detail header). Replaces every emoji avatar in the chrome; the
 * stored emoji stays data and is not rendered. Decorative (the name is always
 * written next to it).
 */
export function Avatar({ name, size = 40, className }: { name: string; size?: 24 | 32 | 40 | 56; className?: string }) {
  const letter = initialOf(name);
  return (
    <i className={["ds-avatar", size !== 40 && `ds-avatar--${size}`, className].filter(Boolean).join(" ")} aria-hidden="true">
      {letter}
    </i>
  );
}

/** First letter of the first word that has one, skipping titles like "Mgr." / "PhDr." / "Dr.". */
export function initialOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const word = words.find((w) => !/\.$/.test(w)) ?? words[0] ?? "";
  const ch = [...word].find((c) => /\p{L}|\p{N}/u.test(c));
  return (ch ?? "?").toLocaleUpperCase("sk");
}
