import { AVATAR_VARIANTS, avatarVariant } from "@/lib/v2/art";

/**
 * The child's avatar is stored in `children.avatar` (text, at most 8 characters) as a short key "a1".."a6" — the six
 * illustrated variants of Design v2 (ASSETS family D). Older rows still hold an emoji; for those the variant falls
 * back to the stable one derived from the child's id, so nothing changes until a parent picks an avatar.
 */
export const AVATAR_KEYS: readonly string[] = Array.from({ length: AVATAR_VARIANTS }, (_, i) => `a${i + 1}`);

/** "a3" for variant 2. */
export function avatarKey(variant: number): string {
  return `a${(((variant % AVATAR_VARIANTS) + AVATAR_VARIANTS) % AVATAR_VARIANTS) + 1}`;
}

/** Variant 0–5 of a stored avatar value; an unknown value (an old emoji) falls back to the one derived from `id`. */
export function childAvatarVariant(avatar: string | null | undefined, id: string): number {
  const m = /^a([1-9])$/.exec(avatar ?? "");
  if (m) {
    const v = Number(m[1]) - 1;
    if (v < AVATAR_VARIANTS) return v;
  }
  return avatarVariant(id);
}

/** Years of birth offered in the child forms: ages 3–15, newest first (the stored year is always kept). */
export function birthYearOptions(currentYear: number, keep?: number | null): number[] {
  const years = Array.from({ length: 13 }, (_, i) => currentYear - 3 - i).filter((y) => y >= 2005 && y <= 2030);
  if (keep != null && !years.includes(keep)) years.push(keep);
  return years.sort((a, b) => b - a);
}
