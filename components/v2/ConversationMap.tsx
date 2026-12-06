import { useTranslations } from "next-intl";
import { Fragment } from "react";
import { AREAS_V2, areaOfConversation } from "@/lib/v2/areas";
import { areaClass, useAreaName } from "./Area";
import { V2Icon } from "./V2Icon";
import type { V2IconName } from "@/lib/v2/art";

export type NodeState = "done" | "half" | "todo";

export interface ConversationMapProps {
  /** state per conversation number (1–20); missing = todo */
  states: Partial<Record<number, NodeState>>;
  /** conversation titles by number, for each node's accessible name ("Mačiatko na strome, vyskúšané") */
  titles?: Partial<Record<number, string>>;
  legend?: boolean;
  className?: string;
}

function MapLabel({ area, icon }: { area: (typeof AREAS_V2)[number]["key"]; icon: V2IconName }) {
  const name = useAreaName(area);
  return (
    <span className="v2-maprow__lab">
      <V2Icon name={icon} />
      {name}
    </span>
  );
}

/**
 * The map of the 20 conversations by area (SPEC §4 Pokrok): five rows (area icon + name in area ink, then nodes).
 * done = filled area mark with a check · half = half fill + ring · todo = a faint unbordered seed (nothing to tick).
 * Lit neighbours are joined by a 2 px area hairline. No ratios, no "x z y". Each node has an accessible name.
 */
export function ConversationMap({ states, titles, legend = true, className }: ConversationMapProps) {
  const tv = useTranslations("evV2");
  const stateName = (s: NodeState) => tv(`map.${s}`).toLocaleLowerCase();
  return (
    <div className={className}>
      <div className="v2-map">
        {AREAS_V2.map((a) => (
          <div key={a.key} className={`v2-maprow ${areaClass(a.key)}`}>
            <MapLabel area={a.key} icon={a.icon} />
            <div className="v2-nodes">
              {a.ids.map((n, k) => {
                const st = states[n] ?? "todo";
                const prev = k > 0 ? (states[a.ids[k - 1]] ?? "todo") : "todo";
                const lit = k > 0 && prev === "done" && st !== "todo";
                return (
                  <Fragment key={n}>
                    {k > 0 && <i className={`v2-link-l${lit ? " v2-link-l--lit" : ""}`} aria-hidden="true" />}
                    <span
                      className={`v2-node v2-node--${st}`}
                      role="img"
                      aria-label={tv("map.nodeLabel", { title: titles?.[n] ?? String(n), state: stateName(st) })}
                    >
                      {st === "done" && <V2Icon name="check" />}
                    </span>
                  </Fragment>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {legend && (
        <div className="v2-legend" aria-hidden="true">
          <span><i className="v2-node v2-node--done"><V2Icon name="check" /></i>{tv("map.done")}</span>
          <span><i className="v2-node v2-node--half" />{tv("map.half")}</span>
          <span><i className="v2-node v2-node--todo" />{tv("map.todo")}</span>
        </div>
      )}
    </div>
  );
}

/** Empty Pokrok: a quiet outline preview of all 20 stops (rings in the area mark at 32 %), nothing to tick. */
export function GhostMap({ className }: { className?: string }) {
  return (
    <div className={["v2-ghostmap", className].filter(Boolean).join(" ")} aria-hidden="true">
      {AREAS_V2.map((a) => (
        <div key={a.key} className={`v2-ghostmap__row ${areaClass(a.key)}`}>
          {a.ids.map((n) => (
            <i key={n} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Which area a conversation belongs to (re-export for screen code that only imports components). */
export { areaOfConversation };
