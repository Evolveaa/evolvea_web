/**
 * Session length of a finished conversation (server side).
 *
 * The draft can live for days (resumed next morning), so wall-clock time since
 * the start is meaningless. The client tracks active time (`activeMs`); drafts
 * from before that field fall back to `startedAt`, and when even that is stale
 * to a per-question estimate.
 */

export const MIN_SESSION_MS = 60 * 1000;
export const MAX_SESSION_MS = 90 * 60 * 1000;
/** A start further back than this is a resumed draft, not one sitting. */
export const STALE_START_MS = 2 * 60 * 60 * 1000;
const ESTIMATE_BASE_MS = 90 * 1000;
const ESTIMATE_PER_QUESTION_MS = 40 * 1000;

const clamp = (v: number) => Math.min(MAX_SESSION_MS, Math.max(MIN_SESSION_MS, v));

export function estimateSessionMs(questionCount: number): number {
  const n = Number.isFinite(questionCount) ? Math.max(0, Math.floor(questionCount)) : 0;
  return clamp(ESTIMATE_BASE_MS + n * ESTIMATE_PER_QUESTION_MS);
}

/** Duration in ms, always within [1 min, 90 min]. */
export function sessionDurationMs(args: {
  activeMs?: unknown;
  startedAt?: unknown;
  now: number;
  questionCount: number;
}): number {
  const { activeMs, startedAt, now, questionCount } = args;
  if (typeof activeMs === "number" && Number.isFinite(activeMs) && activeMs >= 0) return clamp(activeMs);
  const started = typeof startedAt === "string" ? Date.parse(startedAt) : NaN;
  if (Number.isFinite(started) && now - started >= 0 && now - started <= STALE_START_MS) return clamp(now - started);
  return estimateSessionMs(questionCount);
}
