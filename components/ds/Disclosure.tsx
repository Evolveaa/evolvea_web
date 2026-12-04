"use client";

import { useId, useState, type ReactNode } from "react";
import { GroupItem } from "./Group";
import { Icon } from "./Icon";

export interface DisclosureProps {
  title: ReactNode;
  children: ReactNode;
  /** uncontrolled initial state (default closed) */
  defaultOpen?: boolean;
  /** controlled state */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** body text style: 'callout' (14/21 --soft, default) or 'plain' (children styled by caller) */
  body?: "callout" | "plain";
  /** heading level wrapping the toggle button (default 3); null = no heading */
  level?: 2 | 3 | 4 | null;
  className?: string;
  id?: string;
}

/**
 * DESIGN.md §6.13 collapsible. Header row min-height 48, label 15/500, 20px
 * chevron-down (rotates). Body `callout` --soft, padding 0 16 14. Place inside a
 * <Group> (full-width dividers between disclosures).
 */
export function Disclosure({ title, children, defaultOpen = false, open, onOpenChange, body = "callout", level = 3, className, id }: DisclosureProps) {
  const [inner, setInner] = useState(defaultOpen);
  const isOpen = open ?? inner;
  const uid = useId();
  const toggle = () => {
    const next = !isOpen;
    if (open === undefined) setInner(next);
    onOpenChange?.(next);
  };
  return (
    <GroupItem className="disclosure-item">
      <div className={["disclosure", isOpen && "is-open", className].filter(Boolean).join(" ")} id={id}>
        <Heading level={level}>
          <button
            type="button"
            className="disclosure__button"
            aria-expanded={isOpen}
            aria-controls={`${uid}-panel`}
            id={`${uid}-button`}
            onClick={toggle}
          >
            <span className="disclosure__title">{title}</span>
            <Icon name="chevron-down" size={20} className="disclosure__chevron" />
          </button>
        </Heading>
        <div className="disclosure__panel" id={`${uid}-panel`} role="region" aria-labelledby={`${uid}-button`}>
          <div className="disclosure__clip">
            <div className={body === "callout" ? "disclosure__body t-callout" : "disclosure__body"}>{children}</div>
          </div>
        </div>
      </div>
    </GroupItem>
  );
}

function Heading({ level, children }: { level: 2 | 3 | 4 | null; children: ReactNode }) {
  if (level == null) return <div className="disclosure__heading">{children}</div>;
  const H = `h${level}` as "h2" | "h3" | "h4";
  return <H className="disclosure__heading">{children}</H>;
}
