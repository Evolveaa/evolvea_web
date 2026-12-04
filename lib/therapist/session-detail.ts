import type { Json } from "../database.types";
import { parseConversationDetail } from "../conversation/session";

const isObj = (v: Json | undefined): v is { [k: string]: Json | undefined } =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Whether <SessionDetail> would render anything — so callers can skip offering
 *  an empty expansion for sessions that carry no reviewable detail. */
export function hasSessionDetail(detail: Json | null): boolean {
  if (!isObj(detail)) return false;
  if (parseConversationDetail(detail) !== null) return true;
  if (isObj(detail.metacognition)) {
    const m = detail.metacognition;
    if (typeof m.strategy === "string" || typeof m.selfEval === "string") return true;
  }
  if (
    Array.isArray(detail.steps) &&
    detail.steps.some(
      (s) =>
        isObj(s) &&
        ((Array.isArray(s.choices) && s.choices.length > 0) ||
          (isObj(s.fields) && Object.keys(s.fields).length > 0)),
    )
  )
    return true;
  if (Array.isArray(detail.items) && detail.items.length > 0) return true;
  if (typeof detail.moves === "number") return true;
  if (Array.isArray(detail.rounds) && detail.rounds.length > 0) return true;
  return false;
}

