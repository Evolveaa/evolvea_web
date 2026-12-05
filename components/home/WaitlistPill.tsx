"use client";

import { useWaitlist } from "./WaitlistProvider";

/**
 * The header's waiting-list pill (wide screens only). Before joining it is a
 * plain link to the hero card; after joining it turns into a quiet note with
 * the one warm dot: "you're on the list".
 */
export default function WaitlistPill({ cta, ok }: { cta: string; ok: string }) {
  const { state } = useWaitlist();
  if (state.phase === "ok") {
    return (
      <span className="hm-pill hm-pill-ok hm-mh">
        <i aria-hidden="true" />
        {ok}
      </span>
    );
  }
  return (
    <a className="hm-pill hm-mh hm-lift" href="#zoznam" data-jump>
      {cta}
    </a>
  );
}
