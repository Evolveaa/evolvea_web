import type { JoinError, JoinResult } from "./core";

/**
 * Shared state of the two waiting-list cards on the parents' homepage (hero and
 * closing). Pure, so the unit tests can check what the visitor sees after each
 * answer of the server without React.
 */
export type Placement = "hero" | "closing";
export type Phase = "form" | "ok";
/** what the server said no with; "invalid" = the database refused the address */
export type SaveError = JoinError | null;

export interface WaitlistState {
  phase: Phase;
  /** which card the visitor is filling in (the other one keeps its form until success) */
  active: Placement | null;
  email: string;
  /** the visitor's own share code, once the database has answered */
  code: string | null;
  /** the e-mail is being saved (the form button shows the spinner) */
  busy: boolean;
  /** the server's refusal, shown under the form of the `active` card */
  saveError: SaveError;
  /** counts server refusals, so the same message is announced (and the field focused) again */
  errorSeq: number;
  /** counts successful sign-ups (the sphere fires a burst when it changes) */
  joinedKey: number;
}

export const INITIAL_WAITLIST: WaitlistState = {
  phase: "form",
  active: null,
  email: "",
  code: null,
  busy: false,
  saveError: null,
  errorSeq: 0,
  joinedKey: 0,
};

/** The visitor sent the form of one card. */
export function startJoin(s: WaitlistState, email: string, placement: Placement): WaitlistState {
  return { ...s, busy: true, active: placement, email, saveError: null };
}

/** The server answered. A refusal stays on the card that was used (it keeps its address). */
export function settleJoin(s: WaitlistState, res: JoinResult): WaitlistState {
  if ("error" in res) return { ...s, busy: false, saveError: res.error, errorSeq: s.errorSeq + 1 };
  return { ...s, busy: false, saveError: null, phase: "ok", code: res.code, joinedKey: s.joinedKey + 1 };
}
