"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { IconButton } from "@/components/ds";
import { AreaTag, PositionLine, TextSizeSegmented, type AreaKey } from "@/components/v2";

/**
 * "Aa": one 44 px button that opens the SAME three-step control as Profil (Menší · Bežný · Väčší, the selected one
 * visibly marked) under it (the spoken text scales, DESIGN §3). Closes on Escape and on a tap outside.
 */
function TextSizeMenu() {
  const t = useTranslations("evPlayer");
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const onKey = (e: ReactKeyboardEvent) => {
    if (e.key !== "Escape" || !open) return;
    e.preventDefault(); // the player's own Escape (close) skips a handled event
    setOpen(false);
    root.current?.querySelector<HTMLElement>(".cvp-aa")?.focus();
  };

  return (
    <div ref={root} className="cvp-aamenu" onKeyDown={onKey}>
      <button type="button" className="cvp-aa" aria-expanded={open} aria-label={t("textSizeOpen")} onClick={() => setOpen((v) => !v)}>
        <span aria-hidden="true">Aa</span>
      </button>
      {open && (
        <div className="cvp-aamenu__pop">
          <TextSizeSegmented labels />
        </div>
      )}
    </div>
  );
}

export interface PlayerTopProps {
  /** exercise title (desktop bar) */
  title: string;
  area: AreaKey;
  /** "Otázka 3 z 8", "Úvod", "Na záver spolu" */
  stepName: string;
  /** number of questions = segments of the position line */
  questions: number;
  /** 0 before the first question, 1…n on a question, n + 1 on the wrap-up */
  position: number;
  onClose: () => void;
  closeLabel: string;
}

/**
 * Top bar (SPEC §4 Player). Mobile: ✕ · step name over the segment line · Aa. Desktop: one 76 px bar with ✕ (ringed) ·
 * title · area tag · segment line (max 520) · "Otázka 3 z 8" · Aa. The line says where you are, not how well it went.
 */
export function PlayerTop({ title, area, stepName, questions, position, onClose, closeLabel }: PlayerTopProps) {
  return (
    <header className="cvp-top">
      <IconButton icon="close" label={closeLabel} onClick={onClose} className="cvp-top__close" />
      <p className="cvp-top__title" aria-hidden="true">
        {title}
      </p>
      <AreaTag area={area} className="cvp-top__tag" />
      <div className="cvp-top__prog">
        <p className="cvp-top__step ds-num" aria-hidden="true">
          {stepName}
        </p>
        <PositionLine total={questions} current={position} area={area} className="cvp-top__line" />
      </div>
      <TextSizeMenu />
    </header>
  );
}
