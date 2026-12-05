import { AVATAR_VARIANTS, avatarInner, avatarVariant } from "@/lib/v2/art";
import { initialOf } from "@/components/ds/Avatar";

export type AvatarSize = "s" | "m" | "l" | "xl";
const sizeClass = (size?: AvatarSize) => (size ? `v2-av--${size}` : undefined);

/**
 * Child avatar (ASSETS family D, ref/avatar-child.svg): one cream child from the app icon (head circle + rounded
 * body, NO face, no hair, no tuft) on a field colour, an amber spark top-right, clipped to a circle (the markup is
 * `avatarInner`, the same source as public/illustrations/v2/avatar/*.svg). Six variants: the icon blue
 * and the five area inks. A token, not a portrait. Pass `seed` (the child's id) for a stable variant, or `variant` 0–5.
 * Sizes: default 40 · s 30 · m 52 · l 72 · xl 88.
 */
export function ChildAvatar({ seed, variant, size, className }: { seed?: string; variant?: number; size?: AvatarSize; className?: string }) {
  const v = (variant ?? (seed ? avatarVariant(seed) : 0)) % AVATAR_VARIANTS;
  return (
    <span className={["v2-av", sizeClass(size), className].filter(Boolean).join(" ")} aria-hidden="true">
      <svg viewBox="0 0 100 100" focusable="false" dangerouslySetInnerHTML={{ __html: avatarInner(v) }} />
    </span>
  );
}

/** Therapist avatar: initials in Fraunces, `--brand-deep` on `--accent-tint`. Decorative (the name is written next to it). */
export function InitialsAvatar({ name, size, className }: { name: string; size?: AvatarSize; className?: string }) {
  const words = name.trim().split(/\s+/).filter((w) => !/\.$/.test(w));
  const letters = words.length > 1 ? initialOf(words[0]) + initialOf(words[words.length - 1]) : initialOf(name);
  return (
    <span className={["v2-av", "v2-av--init", sizeClass(size), className].filter(Boolean).join(" ")} aria-hidden="true">
      {letters}
    </span>
  );
}
