"use client";

import { Children, useRef, useState, type ReactNode } from "react";

/**
 * The four evening steps: four columns from 900 px, a horizontal swipe strip
 * with scroll-snap and position dots below that.
 */
export default function StepsList({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLOListElement>(null);
  const [i, setI] = useState(0);
  const count = Children.count(children);

  function onScroll() {
    const sc = ref.current;
    const first = sc?.firstElementChild;
    if (!sc || !first) return;
    const w = first.getBoundingClientRect().width + 16;
    setI(Math.min(count - 1, Math.round(sc.scrollLeft / w)));
  }

  return (
    <>
      <ol className="hm-steps" id="steps" ref={ref} onScroll={onScroll}>
        {children}
      </ol>
      <div className="hm-sdots" aria-hidden="true">
        {Array.from({ length: count }, (_, k) => (
          <i key={k} className={k === i ? "hm-on" : undefined} />
        ))}
      </div>
    </>
  );
}
