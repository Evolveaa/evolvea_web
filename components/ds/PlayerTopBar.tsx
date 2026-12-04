"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { IconButton } from "./Button";
import { TextSizeControl } from "./TextSizeControl";

export interface PlayerTopBarProps {
  /** centred step name: "Úvod", "Príbeh", "Otázka 2 z 8", "Na záver spolu", "Úloha 3 z 8" */
  stepName: string;
  /** 1-based index of the current player step */
  current: number;
  /** number of player steps */
  total: number;
  onClose: () => void;
  /**
   * right slot (88px): default = the text-size control; `null` = empty (legacy
   * player, whose tasks are not Fraunces reading); or any node (e.g. a "Pomôcka" link).
   */
  aside?: ReactNode;
  /** accessible name of the close button (default "Zavrieť cvičenie") */
  closeLabel?: string;
}

/**
 * DESIGN.md §6.14: sticky top bar under the safe area — close (44 target),
 * centred step name (13/500 --soft), right slot — and the 3px continuous
 * progress line (width animates 240ms). On ≥ 768 it shares the player column.
 */
export function PlayerTopBar({ stepName, current, total, onClose, aside, closeLabel }: PlayerTopBarProps) {
  const t = useTranslations("ev");
  const pct = total > 0 ? Math.min(100, Math.max(0, (current / total) * 100)) : 0;
  return (
    <header className="player-bar">
      <div className="player-bar__row">
        <IconButton icon="close" label={closeLabel ?? t("player.close")} onClick={onClose} className="player-bar__close" />
        <p className="player-bar__step ds-num" aria-hidden="true">
          {stepName}
        </p>
        <div className="player-bar__aside">{aside === undefined ? <TextSizeControl className="player-bar__size" /> : aside}</div>
      </div>
      <div
        className="player-bar__track"
        role="progressbar"
        aria-label={t("player.progress")}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-valuetext={stepName}
      >
        <span className="player-bar__fill" style={{ width: `${pct}%` }} />
      </div>
    </header>
  );
}
