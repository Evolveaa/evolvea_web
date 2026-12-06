import type { PlanWithItems, SessionRow } from "@/lib/data/parent";

/**
 * Non-production fixture for `/app/plan?preview=plan` (never reachable in a production build: the page only imports
 * this when NODE_ENV !== "production"). A plan with six items (four conversations, two legacy exercises), two of them
 * done: one today, one last week. times_per_week stays in the rows (as in the DB) and is never rendered.
 */
const conv = (slug: string, area: string, stimulusKind: string, questionCount: number, pictureCount: number) => ({
  type: "conversation",
  slug,
  area,
  stimulusKind,
  questionCount,
  pictureCount,
});

const item = (n: number, exerciseId: string, title: string, domain: string, content: unknown, times: number, minutes = 5) =>
  ({
    id: `pi-${n}`,
    plan_id: "plan-preview",
    exercise_id: exerciseId,
    sort_order: n,
    times_per_week: times,
    exercises: { id: exerciseId, title, domain, content, duration_minutes: minutes },
  }) as unknown;

export function previewPlan(now = new Date()): { plan: PlanWithItems; sessions: SessionRow[]; therapist: string; titles: Record<string, string> } {
  const plan = {
    id: "plan-preview",
    title: "Hláska R a rozprávanie",
    note: "Tento týždeň hlavne hláska R. Stačí päť minút pred večerou, nič nenúťte. Ak dieťa odpovie celou vetou, pochváľte ho a choďte ďalej.",
    created_at: new Date(now.getTime() - 3 * 86_400_000).toISOString(),
    therapist_id: "t-preview",
    plan_items: [
      item(1, "e-15", "Čo sem nepatrí?", "vocabulary", conv("cv-15", "logic", "pictures", 8, 6), 2),
      item(2, "e-11", "Hláskoví detektívi: prvá a posledná hláska", "phonemic_awareness", conv("cv-11", "sounds", "parent", 8, 0), 3),
      item(3, "e-04", "Slovná hra: rýmy a slabiky", "phonemic_awareness", conv("cv-04", "sounds", "parent", 8, 0), 1),
      item(4, "e-17", "Rozbitý hrnček", "guided", conv("cv-17", "feelings", "read", 6, 0), 1),
      item(5, "e-r1", "Rozprávanie podľa obrázkov", "narrative", { type: "other" }, 2),
      item(6, "e-a1", "Pozorné počúvanie", "attention", { type: "other" }, 2, 10),
    ],
  } as unknown as PlanWithItems;
  const at = (daysAgo: number, exerciseId: string) =>
    ({ id: `s-${daysAgo}-${exerciseId}`, exercise_id: exerciseId, detail: null, started_at: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(), completed_at: new Date(now.getTime() - daysAgo * 86_400_000 + 600_000).toISOString() }) as unknown as SessionRow;
  return {
    plan,
    sessions: [at(0, "e-04"), at(8, "e-15")],
    therapist: "Mgr. Jana Kováčová",
    titles: {},
  };
}
