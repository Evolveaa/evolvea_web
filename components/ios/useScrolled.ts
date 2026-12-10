"use client";

import { useEffect, useState } from "react";

/** true once the page has scrolled a few points: bars switch from the page ground to the translucent material. */
export function useScrolled(threshold = 4): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const read = () => setOn(window.scrollY > threshold);
    read();
    window.addEventListener("scroll", read, { passive: true });
    return () => window.removeEventListener("scroll", read);
  }, [threshold]);
  return on;
}
