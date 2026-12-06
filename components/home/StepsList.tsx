"use client";

import { Children, useRef, useState, type ReactNode } from "react";

/**
 * The four evening steps: four columns from 900 px, below that a horizontal
 * strip with scroll-snap and quiet position dots. The list is named by the
 * section heading (labelledBy) and takes focus, so the arrow keys can scroll it.
 */
export default function StepsList({ children, labelledBy }: { children: ReactNode; labelledBy: string }) {
  const ref = useRef<HTMLOListElement>(null);
  const [i, setI] = useState(0);
  const count = Children.count(children);

  function onScroll() {
    const sc = ref.current;
    const first = sc?.firstElementChild;
    if (!sc || !first) return;
    const w = first.getBoundingClientRect().width + 14;
    setI(Math.max(0, Math.min(count - 1, Math.round(sc.scrollLeft / w))));
  }

  return (
    <>
      {/* focusable, so a keyboard user can scroll the strip below 900 px (WCAG 2.1.1) */}
      <ol className="hm-steps" ref={ref} onScroll={onScroll} aria-labelledby={labelledBy} tabIndex={0}>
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
