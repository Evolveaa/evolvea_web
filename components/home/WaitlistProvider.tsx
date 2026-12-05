"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { joinWaitlist } from "@/lib/waitlist/actions";
import type { JoinSource } from "@/lib/waitlist/core";

export type Placement = "hero" | "closing";
export type Phase = "form" | "step2" | "ok";
export type SaveError = "rate" | "unknown" | null;

export interface WaitlistState {
  phase: Phase;
  /** which card the visitor is filling in (the other one keeps its form until success) */
  active: Placement | null;
  email: string;
  age: number | null;
  interests: string[];
  /** the visitor's own share code, once the database has answered */
  code: string | null;
  busy: boolean;
  saveError: SaveError;
  /** the server refused the address → the card goes back to its form with this message */
  bounced: { placement: Placement; seq: number } | null;
  /** counts successful sign-ups (the sphere fires a burst when it changes) */
  joinedKey: number;
}

export interface HomeContext {
  /** every conversation's age range — the success card says how many suit the child */
  ageRanges: { ageMin: number; ageMax: number }[];
  /** ages offered as chips in the second step */
  ageOptions: number[];
  total: number;
  areaCount: number;
  /** families on the list, only when the real number is above the threshold */
  count: number | null;
}

interface Api extends HomeContext {
  state: WaitlistState;
  begin: (email: string, placement: Placement, hp: string) => void;
  save: (choice: { age: number | null; interests: string[] }) => Promise<void>;
}

const Ctx = createContext<Api | null>(null);

export function useWaitlist(): Api {
  const v = useContext(Ctx);
  if (!v) throw new Error("useWaitlist outside WaitlistProvider");
  return v;
}

const INITIAL: WaitlistState = {
  phase: "form",
  active: null,
  email: "",
  age: null,
  interests: [],
  code: null,
  busy: false,
  saveError: null,
  bounced: null,
  joinedKey: 0,
};

/**
 * Shared state of the two waiting-list cards (hero and closing). The e-mail and the
 * optional second step stay in the browser until "Uložiť" / "Preskočiť": the
 * database function is idempotent and never updates an entry, so it is called
 * exactly once (lib/waitlist/actions.ts) with e-mail + age + interests.
 */
export default function WaitlistProvider({ ctx, children }: { ctx: HomeContext; children: ReactNode }) {
  const [state, setState] = useState<WaitlistState>(INITIAL);
  const attribution = useRef<{ ref: string | null; source: JoinSource }>({ ref: null, source: {} });
  const hpRef = useRef("");
  const placementRef = useRef<Placement>("hero");
  const emailRef = useRef("");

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

  const begin = useCallback((email: string, placement: Placement, hp: string) => {
    hpRef.current = hp;
    placementRef.current = placement;
    emailRef.current = email;
    setState((s) => ({ ...s, phase: "step2", active: placement, email, saveError: null, bounced: null }));
  }, []);

  const save = useCallback(async (choice: { age: number | null; interests: string[] }) => {
    setState((s) => ({ ...s, busy: true, saveError: null }));
    let res;
    try {
      res = await joinWaitlist({
        email: emailRef.current,
        age: choice.age,
        interests: choice.interests,
        ref: attribution.current.ref,
        source: { ...attribution.current.source, placement: placementRef.current },
        hp: hpRef.current,
      });
    } catch {
      res = { error: "unknown" as const };
    }
    setState((s) => {
      if ("error" in res) {
        if (res.error === "invalid")
          return { ...s, busy: false, phase: "form", active: null, bounced: { placement: placementRef.current, seq: (s.bounced?.seq ?? 0) + 1 } };
        return { ...s, busy: false, saveError: res.error };
      }
      return {
        ...s,
        busy: false,
        phase: "ok",
        code: res.code,
        age: choice.age,
        interests: choice.interests,
        joinedKey: s.joinedKey + 1,
      };
    });
  }, []);

  const api = useMemo<Api>(() => ({ ...ctx, state, begin, save }), [ctx, state, begin, save]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
