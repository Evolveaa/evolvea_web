import type { AreaKey } from "@/lib/v2/areas";
import { areaClass } from "./Area";

export interface WeekDay {
  /** short label under the column: "Po", "Ut" … */
  label: string;
  /** accessible text for the day, e.g. "Streda: 2 rozhovory" (compose it from messages) */
  text: string;
  /** one soft dot per session, in the area colour of that conversation */
  areas: readonly AreaKey[];
  state?: "past" | "today" | "future";
}

/**
 * Seven soft columns (64 h, r12, `--paper-2`), one area dot per session. Today = accent ring + accent tint,
 * future days = 45 % paper, no border. NO counter and no "v rade" (SPEC §0.3): a day never shows how many in a row.
 */
export function WeekStrip({ days, label, className }: { days: readonly WeekDay[]; label?: string; className?: string }) {
  return (
    <div className={["v2-week", className].filter(Boolean).join(" ")} role="list" aria-label={label}>
      {days.map((d, i) => (
        <div key={i} role="listitem" className={["v2-day", d.state && d.state !== "past" && `v2-day--${d.state}`].filter(Boolean).join(" ")} aria-label={d.text} aria-current={d.state === "today" ? "date" : undefined}>
          <div className="v2-day__col" aria-hidden="true">
            {d.areas.map((a, k) => (
              <i key={k} className={areaClass(a)} />
            ))}
          </div>
          <span className="v2-day__lbl" aria-hidden="true">
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}
