import type { Json } from "@/lib/database.types";
import type { GoalRow } from "@/lib/data/clinical";
import type { SessionRow } from "@/lib/data/parent";
import type { DraftHint } from "@/lib/conversation/draftHint";
import { areaOfConversation } from "@/lib/v2/areas";
import type { QType, Tier } from "@/lib/conversation/types";

/**
 * Non-production preview switch for Pokrok (`?preview=<state>`, ignored when NODE_ENV is "production"), so every
 * state can be looked at without touching the real database:
 *  - `empty`     no records at all
 *  - `filled`    eight finished conversations over two weeks, one unfinished (the mockup's data)
 *  - `therapist` like `filled`, shown as a family with a connected speech therapist
 *  - `draft`     the real records plus an unfinished conversation
 *  - `none`      the real records, shown as a family without a therapist (the same name as on the other screens)
 */
export type PreviewState = "empty" | "filled" | "therapist" | "draft" | "none";

export function previewOf(raw: string | string[] | undefined): PreviewState | null {
  if (process.env.NODE_ENV === "production") return null;
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v === "empty" || v === "filled" || v === "therapist" || v === "draft" || v === "none" ? v : null;
}

const QTYPES_ROTATION: QType[] = ["completion", "recall", "open", "wh", "distancing"];

/** [conversation number, minutes ago, minutes spent, tiers of the answers] */
const FIXTURE: [number, number, number, (Tier | null)[]][] = [
  [4, 55, 6, ["strong", "strong", "partial", "strong", "needs", "strong"]],
  [11, 60 * 24 * 4 + 200, 11, ["partial", "strong", "needs", "strong", "strong", "partial", "strong"]],
  [2, 60 * 24 * 5 + 120, 14, ["strong", "partial", "strong", "needs", "partial", "strong"]],
  [3, 60 * 24 * 5 + 20, 12, ["needs", "partial", "strong", "needs", "partial", "strong"]],
  [1, 60 * 24 * 7 + 300, 13, ["strong", "strong", "strong", "partial", "strong", "needs"]],
  [16, 60 * 24 * 12, 9, ["partial", "strong", "strong", "needs", "strong"]],
  [13, 60 * 24 * 14, 10, ["strong", "partial", "partial", "strong", "needs"]],
  [6, 60 * 24 * 16, 11, ["strong", "needs", "strong", "partial", "strong", "strong"]],
];

export function fixtureSessions(childId: string, slugTitle: (slug: string) => string, now: Date): SessionRow[] {
  return FIXTURE.map(([n, ago, min, tiers], k) => {
    const slug = `cv-${String(n).padStart(2, "0")}`;
    const started = new Date(now.getTime() - ago * 60_000);
    const answers = tiers.map((tier, i) => ({
      i,
      type: QTYPES_ROTATION[i % QTYPES_ROTATION.length],
      q: `${slugTitle(slug)}: ${i + 1}. otázka`,
      tier,
    }));
    const detail = {
      conversation: { v: 1, slug, lang: "sk", area: areaOfConversation(n) ?? "stories", answers },
    } as unknown as Json;
    return {
      id: `00000000-0000-4000-8000-${String(k + 1).padStart(12, "0")}`,
      child_id: childId,
      exercise_id: `preview-${slug}`,
      plan_item_id: null,
      support_level: 3,
      started_at: started.toISOString(),
      completed_at: new Date(started.getTime() + min * 60_000).toISOString(),
      duration_seconds: min * 60,
      score_correct: null,
      score_total: null,
      hints_used: 0,
      detail,
      parent_note: null,
    };
  });
}

/** The unfinished conversation of the preview: the first logic conversation that is not finished (cv-15). */
export const FIXTURE_DRAFT: DraftHint = { slug: "cv-15", step: 3 };

export const fixtureDoneSlugs = (): Map<string, { count: number; lastAt: string }> =>
  new Map(FIXTURE.map(([n]) => [`cv-${String(n).padStart(2, "0")}`, { count: 1, lastAt: "" }]));

/** Goals of the `therapist` preview (words only: no percentages reach the parent). */
export function fixtureGoals(childId: string, now: Date): GoalRow[] {
  const iso = (days: number) => new Date(now.getTime() + days * 86_400_000).toISOString();
  const base = { child_id: childId, therapist_id: "preview", baseline_pct: null, achieved_at: null, created_at: iso(-20) };
  return [
    { ...base, id: "g1", domain: "phonemic_awareness", status: "active", target_pct: 80, target_date: iso(30), title: "Rozpoznať prvú hlásku v slove" },
    { ...base, id: "g2", domain: "narrative", status: "active", target_pct: null, target_date: null, title: "Prerozprávať krátky príbeh vlastnými slovami" },
  ];
}
