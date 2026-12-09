"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_TEXT_SCALE, TEXT_SCALES, textScaleCookie, type TextScale } from "@/lib/ui/textScale";

interface Ctx {
  scale: TextScale;
  setScale: (scale: TextScale) => void;
}

const TextScaleCtx = createContext<Ctx>({ scale: DEFAULT_TEXT_SCALE, setScale: () => {} });

/**
 * Holds the in-app text size for one DS root. DsRoot passes the value it read
 * from the `ev_text_scale` cookie, so server and client agree. Changing it
 * writes the cookie and sets `--text-scale` on the `.ev` root right away.
 */
export function TextScaleProvider({ initial, children }: { initial: TextScale; children: ReactNode }) {
  const [scale, setState] = useState<TextScale>(initial);
  const setScale = useCallback((next: TextScale) => {
    if (!TEXT_SCALES.includes(next)) return;
    setState(next);
    document.cookie = textScaleCookie(next);
    document.querySelectorAll<HTMLElement>(".ev, .ap").forEach((el) => {
      el.style.setProperty("--text-scale", String(next));
      el.style.setProperty("--ts", String(next));
    });
  }, []);
  const value = useMemo(() => ({ scale, setScale }), [scale, setScale]);
  return <TextScaleCtx.Provider value={value}>{children}</TextScaleCtx.Provider>;
}

export const useTextScale = () => useContext(TextScaleCtx);
