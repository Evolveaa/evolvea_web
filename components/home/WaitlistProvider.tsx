"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { joinWaitlist } from "@/lib/waitlist/actions";
import { buildJoinInput, type JoinResult, type JoinSource } from "@/lib/waitlist/core";
import { INITIAL_WAITLIST, settleJoin, startJoin, type Placement, type WaitlistState } from "@/lib/waitlist/state";

export type { Placement, Phase, SaveError, WaitlistState } from "@/lib/waitlist/state";

export interface HomeContext {
  total: number;
  areaCount: number;
  /** families on the list, only when the real number is above the threshold */
  count: number | null;
}

interface Api extends HomeContext {
  state: WaitlistState;
  begin: (email: string, placement: Placement, hp: string) => Promise<void>;
}

const Ctx = createContext<Api | null>(null);

export function useWaitlist(): Api {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWaitlist outside WaitlistProvider");
  return v;
}

/**
 * Shared state of the two waiting-list cards (hero and closing). One step: the
 * e-mail is saved straight away (lib/waitlist/actions.ts, the database function
 * is idempotent per e-mail) and both cards switch to the success state together.
 */
export default function WaitlistProvider({ ctx, children }: { ctx: HomeContext; children: ReactNode }) {
  const [state, setState] = useState<WaitlistState>(INITIAL_WAITLIST);
  const attribution = useRef<{ ref: string | null; source: JoinSource }>({ ref: null, source: {} });
  const busyRef = useRef(false);

  // utm_*, the referring page and ?od=<code>, read once on arrival (no cookie, nothing stored)
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const source: JoinSource = {};
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const) {
      const v = q.get(k);
      if (v) source[k] = v;
    }
    try {
      if (document.referrer && new URL(document.referrer).origin !== location.origin) source.referrer = document.referrer;
    } catch {
      /* no usable referrer */
    }
    attribution.current = { ref: q.get("od"), source };
  }, []);

  const begin = useCallback(async (email: string, placement: Placement, hp: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setState((s) => startJoin(s, email, placement));
    let res: JoinResult;
    try {
      res = await joinWaitlist(buildJoinInput({ email, hp, ref: attribution.current.ref, source: attribution.current.source, placement }));
    } catch {
      res = { error: "unknown" };
    }
    busyRef.current = false;
    setState((s) => settleJoin(s, res));
  }, []);

  const api = useMemo<Api>(() => ({ ...ctx, state, begin }), [ctx, state, begin]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
