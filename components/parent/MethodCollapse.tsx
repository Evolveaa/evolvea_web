"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { V2Icon } from "@/components/v2";

const subscribeHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};
const getHash = () => window.location.hash.slice(1);
const getServerHash = () => "";

/**
 * A collapsed card ("Ako to funguje": the old Metodika, the privacy text). Closed by default, and opened
 * by its own `#anchor` (old links to `/app/profile/about#metodika`), never by itself otherwise.
 */
export function MethodCollapse({ anchor, summary, children }: { anchor?: string; summary: ReactNode; children: ReactNode }) {
  const hash = useSyncExternalStore(subscribeHash, getHash, getServerHash);
  const [manual, setManual] = useState<boolean | null>(null);
  const [seenHash, setSeenHash] = useState("");
  // a new hash that targets this card wins over an earlier manual toggle
  if (anchor && hash === anchor && seenHash !== hash) {
    setSeenHash(hash);
    setManual(true);
  }
  const open = manual ?? false;
  return (
    <details className="v2-m-more" open={open} onToggle={(e) => setManual(e.currentTarget.open)}>
      <summary>
        <span>{summary}</span>
        <V2Icon name="chevD" size="s" />
      </summary>
      <div className="v2-m-more__body">{children}</div>
    </details>
  );
}
