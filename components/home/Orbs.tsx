"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import HomeOrb from "./HomeOrb";
import { useWaitlist } from "./WaitlistProvider";

/**
 * The hero sphere. A warm glow behind it fades in after a moment and flares for
 * a couple of seconds (plus a burst of synapses) when someone joins the list.
 */
export function HeroOrb() {
  const t = useTranslations("evHome");
  const { state } = useWaitlist();
  const [on, setOn] = useState(false);
  const [bright, setBright] = useState(false);
  const key = state.joinedKey;

  useEffect(() => {
    const reduced = new URLSearchParams(location.search).has("static") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(() => setOn(true), reduced ? 0 : 350);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!key) return;
    const a = window.setTimeout(() => setBright(true), 0);
    const b = window.setTimeout(() => setBright(false), 2600);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [key]);

  return (
    <div className={`hm-orbw${on ? " hm-on" : ""}${bright ? " hm-bright" : ""}`} id="orbw" aria-hidden="true">
      <HomeOrb
        ink="#345EAC"
        warm="#E9A93A"
        wordColor="#23407A"
        base={0.06}
        depth={0.42}
        vel={0.0001}
        warmDots
        words={[1, 2, 3, 4, 5, 6].map((i) => t(`orb.w${i}`))}
        burstKey={key}
      />
    </div>
  );
}

/** Pale echo of the sphere behind the closing invitation (ambient only). */
export function NightOrb() {
  const t = useTranslations("evHome");
  return (
    <div className="hm-night-orb" aria-hidden="true">
      <HomeOrb
        ink="#F5F3EC"
        warm="#F4C25A"
        wordColor="#F4D48C"
        base={0.05}
        depth={0.4}
        vel={0.00008}
        interactive={false}
        words={[1, 2, 3].map((i) => t(`orb.n${i}`))}
      />
    </div>
  );
}
