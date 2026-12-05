/** Pure helpers of the onboarding child form (no server or React imports: unit-tested). */

/** Ages offered by the chips (the product is for 6–12 year olds). */
export const ONBOARDING_AGES = [6, 7, 8, 9, 10, 11, 12] as const;
export const MAX_NAME_LENGTH = 60;

/** First name for the child row: trimmed, collapsed spaces, never empty (falls back to the localized default). */
export function normalizeChildName(raw: string, fallback: string): string {
  const name = raw.replace(/\s+/g, " ").trim().slice(0, MAX_NAME_LENGTH).trim();
  return name || fallback.trim().slice(0, MAX_NAME_LENGTH) || "Child";
}

/** Birth year from the chosen age; `null` when no valid age was chosen. */
export function birthYearForAge(age: number | null | undefined, now: Date = new Date()): number | null {
  if (typeof age !== "number" || !Number.isInteger(age)) return null;
  if (!(ONBOARDING_AGES as readonly number[]).includes(age)) return null;
  return now.getFullYear() - age;
}
