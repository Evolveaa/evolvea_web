import type { FamilyOverview } from "../data/therapist";

/**
 * Triage of the therapist dashboard (DESIGN-WEB §5.4, §2.17). Pure, so it can
 * be unit-tested; the page only renders the result.
 *
 * Reasons are ordered by how much they ask of the therapist: silence, behind
 * plan, slowed, unread message. The first one is the main reason (drawn as the
 * inverted tag).
 */
export type TriageReason =
  | { kind: "silent"; days: number | null }
  | { kind: "behind" }
  | { kind: "slowed" }
  | { kind: "unread"; count: number };

/** Fewer sessions this week than half of the weekly target (and not a brand-new family). */
export function isBehindPlan(f: Pick<FamilyOverview, "weeklyTarget" | "sessionsWeek" | "engagement">): boolean {
  return f.weeklyTarget > 0 && f.sessionsWeek < Math.ceil(f.weeklyTarget / 2) && f.engagement !== "fresh";
}

export function triageReasons(f: FamilyOverview): TriageReason[] {
  const out: TriageReason[] = [];
  if (f.engagement === "silent") out.push({ kind: "silent", days: f.daysSinceLast });
  // "behind plan" is implied by silence, so it is not listed twice
  if (isBehindPlan(f) && f.engagement !== "silent") out.push({ kind: "behind" });
  if (f.engagement === "slowed") out.push({ kind: "slowed" });
  if (f.unread > 0) out.push({ kind: "unread", count: f.unread });
  return out;
}

/** A family lands in triage when the data says the therapist should act. */
export function needsAttention(f: FamilyOverview): boolean {
  return f.unread > 0 || f.engagement === "silent" || f.engagement === "slowed" || isBehindPlan(f);
}

/** Families with no session in the 30-day window sort as most quiet, not least. */
const quietDays = (f: FamilyOverview): number => f.daysSinceLast ?? (f.engagement === "fresh" ? -1 : 9999);

/** Sorted by days of silence, then unread messages. */
export function splitFamilies(families: FamilyOverview[]): { attention: FamilyOverview[]; calm: FamilyOverview[] } {
  const attention = families
    .filter(needsAttention)
    .sort((a, b) => quietDays(b) - quietDays(a) || b.unread - a.unread);
  const calm = families.filter((f) => !needsAttention(f));
  return { attention, calm };
}
