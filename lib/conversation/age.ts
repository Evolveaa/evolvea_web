import { isReflection } from "./meta";

/**
 * Age filter for the conversation catalog (REDESIGN §1.2). Pure and isomorphic.
 * The exercises are written for children aged 6–12.
 */

const APP_TZ = "Europe/Bratislava";

export const AGES = [6, 7, 8, 9, 10, 11, 12] as const;
export type FilterAge = (typeof AGES)[number];
/** A specific age, or every exercise. */
export type AgeFilter = FilterAge | "all";

const isFilterAge = (n: number): n is FilterAge => (AGES as readonly number[]).includes(n);

/** Current calendar year in the app timezone (a child born on 31 Dec must not age early on a UTC host). */
function appYear(now: Date): number {
  return Number(now.toLocaleDateString("en-US", { timeZone: APP_TZ, year: "numeric" }));
}

/**
 * Age from the birth year only (the product stores no birth date):
 * current year (Europe/Bratislava) − birth year. null when unknown or implausible.
 */
export function childAge(birthYear: number | null | undefined, now = new Date()): number | null {
  if (typeof birthYear !== "number" || !Number.isInteger(birthYear)) return null;
  const age = appYear(now) - birthYear;
  return age >= 0 && age <= 30 ? age : null;
}

/** Default filter: the age if 6–12, 6 for younger children, `all` for older or unknown. */
export function defaultAgeFilter(age: number | null | undefined): AgeFilter {
  if (typeof age !== "number" || !Number.isFinite(age)) return "all";
  if (age < 6) return 6;
  if (age > 12) return "all";
  const a = Math.floor(age);
  return isFilterAge(a) ? a : "all";
}

/** `?age=6..12|all` → filter; anything else → `fallback`. */
export function parseAgeFilter(raw: string | string[] | null | undefined, fallback: AgeFilter): AgeFilter {
  const v = Array.isArray(raw) ? raw[0] : raw;
  if (v === "all") return "all";
  if (typeof v !== "string" || !/^\d{1,2}$/.test(v)) return fallback;
  const n = Number(v);
  return isFilterAge(n) ? n : fallback;
}

/** Does the exercise fit the filter? */
export function fitsAge(ex: { ageMin: number; ageMax: number }, filter: AgeFilter): boolean {
  return filter === "all" || (filter >= ex.ageMin && filter <= ex.ageMax);
}

type Recommendable = { slug: string; n: number; ageMin: number; ageMax: number };

/**
 * The next conversation to suggest: the first exercise (by number) that fits the
 * filter and was never done. The reflection (cv-05) is never suggested on its own.
 * null = everything fitting is done (the all-done state).
 */
export function recommendedNext<T extends Recommendable>(
  catalog: readonly T[],
  filter: AgeFilter,
  done: ReadonlySet<string> | ReadonlyMap<string, unknown>,
): T | null {
  return (
    [...catalog]
      .sort((a, b) => a.n - b.n)
      .find((ex) => fitsAge(ex, filter) && !isReflection(ex) && !done.has(ex.slug)) ?? null
  );
}

/** Order in which untouched areas are offered: thinking about thinking is what Evolvea is about. */
export const AREA_PRIORITY = ["thinking", "stories", "feelings", "logic", "sounds"] as const;

/**
 * "Na dnes": the first undone fitting exercise of the area the child has practised least, so an evening of stories is
 * followed by something else. Ties go by AREA_PRIORITY. null = everything fitting is done.
 */
export function suggestToday<T extends Recommendable & { area: (typeof AREA_PRIORITY)[number] }>(
  catalog: readonly T[],
  filter: AgeFilter,
  done: ReadonlySet<string> | ReadonlyMap<string, unknown>,
): T | null {
  const doneIn = (area: string) => catalog.filter((ex) => ex.area === area && !isReflection(ex) && done.has(ex.slug)).length;
  const next = AREA_PRIORITY.flatMap((area) => {
    const ex = recommendedNext(
      catalog.filter((c) => c.area === area),
      filter,
      done,
    );
    return ex ? [{ ex, count: doneIn(area) }] : [];
  });
  // sort is stable: equal counts keep the priority order
  return next.sort((a, b) => a.count - b.count)[0]?.ex ?? null;
}
