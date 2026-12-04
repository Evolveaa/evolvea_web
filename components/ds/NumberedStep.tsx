"use client";

import type { ReactNode } from "react";
import { GroupItem } from "./Group";

export interface NumberedStepProps {
  n: number;
  title: ReactNode;
  description?: ReactNode;
}

/**
 * DESIGN.md §6.28: grid 28px 1fr, gap 12, padding 12/16; 28px round --fill
 * number (13/600 --soft); title 16/600; description `callout` --soft.
 * Divider inset 56. Use inside <Group list>.
 */
export function NumberedStep({ n, title, description }: NumberedStepProps) {
  return (
    <GroupItem className="step-item">
      <div className="numbered-step">
        <span className="numbered-step__n ds-num" aria-hidden="true">
          {n}
        </span>
        <div className="numbered-step__text">
          <div className="numbered-step__title">
            <span className="visually-hidden">{n}. </span>
            {title}
          </div>
          {description != null && <div className="numbered-step__desc">{description}</div>}
        </div>
      </div>
    </GroupItem>
  );
}
