"use client";

import { useEffect, useRef, useState } from "react";

const G = 10;
const R = 2.3;
const EVENING_HOUR = 19;

/**
 * 168 dots = the hours of a child's week (24 columns × 7 rows). The seven amber
 * ones are the evenings at 19:00 — the only thing this page asks of a family.
 * The dots light up once when scrolled into view.
 */
export default function Week168({ label }: { label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = new URLSearchParams(location.search).has("static") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof IntersectionObserver !== "function") {
      const id = window.setTimeout(() => setOn(true), 0);
      return () => clearTimeout(id);
    }
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setOn(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const dots = [];
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      const ev = h === EVENING_HOUR;
      dots.push(
        <circle
          key={d * 24 + h}
          cx={h * G + G / 2}
          cy={d * G + G / 2}
          r={ev ? R + 0.8 : R}
          className={ev ? "hm-e" : "hm-b"}
          style={{ ["--i" as string]: d * 24 + h, ["--d" as string]: d }}
        />,
      );
    }
  }
  return (
    <div className={`hm-d168${on ? " hm-on" : ""}`} ref={ref}>
      <svg viewBox={`0 0 ${24 * G} ${7 * G}`} role="img" aria-label={label}>
        {dots}
      </svg>
    </div>
  );
}
