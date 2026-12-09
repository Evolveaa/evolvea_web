"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Large-title navigation: the title is a 34/700 heading with an optional trailing control (the child avatar). When it
 * scrolls out of view a translucent bar with the 17/600 title fades in, as in every iOS app.
 */
export function LargeTitle({ title, trailing }: { title: string; trailing?: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setCollapsed(!e.isIntersecting), { rootMargin: "-44px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <>
      <div className="ap-navbar" data-on={collapsed} aria-hidden="true">
        {title}
      </div>
      <div className="ap-large-row">
        <h1 ref={ref} className="ap-large" tabIndex={-1}>
          {title}
        </h1>
        {trailing}
      </div>
    </>
  );
}
