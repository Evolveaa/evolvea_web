"use client";

import { useState } from "react";
import { V2Icon, type V2IconName } from "@/components/v2";

export interface QTypeItem {
  key: string;
  icon: V2IconName;
  name: string;
  desc: string;
}

/**
 * The five question types as an icon grid. Tap a tile to read what the type is for: the text appears in one
 * fixed panel below (the first type is shown from the start, so nothing jumps and nothing moves by itself).
 */
export function MethodQTypes({ items, label }: { items: QTypeItem[]; label: string }) {
  const [active, setActive] = useState(items[0]?.key);
  const current = items.find((i) => i.key === active) ?? items[0];
  return (
    <div className="v2-m-qt">
      <div className="v2-m-qt__grid" role="group" aria-label={label}>
        {items.map((i) => (
          <button key={i.key} type="button" className="v2-m-qt__tile" aria-pressed={i.key === current?.key} onClick={() => setActive(i.key)}>
            <V2Icon name={i.icon} size="l" />
            <span>{i.name}</span>
          </button>
        ))}
      </div>
      {current && (
        <p className="v2-m-qt__read v2-body" aria-live="polite">
          <b>{current.name}</b> {current.desc}
        </p>
      )}
    </div>
  );
}
