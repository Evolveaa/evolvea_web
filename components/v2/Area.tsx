import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { areaFamily, areaIcon, isDomainKey, type AreaOrDomain } from "@/lib/v2/areas";
import type { V2IconName } from "@/lib/v2/art";
import { V2Icon } from "./V2Icon";

/** The CSS class that binds the area palette (`.a-<family>`); legacy domains take their family. */
export const areaClass = (area: AreaOrDomain) => `a-${areaFamily(area)}`;

/** Localised short name of an area (Príbehy …) or a legacy domain (Výslovnosť …). */
export function useAreaName(area: AreaOrDomain): string {
  const t = useTranslations("evV2");
  return isDomainKey(area) ? t(`domains.${area}`) : t(`areas.${area}`);
}

/**
 * Area icon tile (SPEC §5): a 44 (or 36 small) r12 square in `--a-tint` with the icon in `--a-ink`.
 * Replaces exercise numbers everywhere. Decorative: put the area name next to it.
 */
export function AreaMark({ area, size = "m", className }: { area: AreaOrDomain; size?: "m" | "s"; className?: string }) {
  return (
    <span className={["v2-tile", size === "s" && "v2-tile--s", areaClass(area), className].filter(Boolean).join(" ")} aria-hidden="true">
      <V2Icon name={areaIcon(area) as V2IconName} />
    </span>
  );
}

/** Small tinted tag (h 26): icon + area name in the area ink ("Logika"). `label` overrides the name. */
export function AreaTag({ area, label, className }: { area: AreaOrDomain; label?: ReactNode; className?: string }) {
  const name = useAreaName(area);
  return (
    <span className={["v2-tag", areaClass(area), className].filter(Boolean).join(" ")}>
      <V2Icon name={areaIcon(area) as V2IconName} />
      {label ?? name}
    </span>
  );
}

/**
 * Filter chip (h 34, card with a rule border): an 8 px area-mark dot and the name in area ink.
 * `on` = ink fill ("Všetky"). Use `area` for the five areas, omit it for the neutral "all" chip.
 */
export function AreaChip({ area, label, on, className }: { area?: AreaOrDomain; label?: ReactNode; on?: boolean; className?: string }) {
  const name = useAreaName(area ?? "stories");
  return (
    <span className={["v2-chip", area && "v2-chip--area", area && areaClass(area), on && "v2-chip--on", className].filter(Boolean).join(" ")}>
      {area && <i className="v2-chip__dot" />}
      {label ?? (area ? name : null)}
    </span>
  );
}

/** Count pill in the area tint ("5"), for chapter headers. */
export function AreaCount({ area, children }: { area: AreaOrDomain; children: ReactNode }) {
  return <span className={["v2-count", areaClass(area)].join(" ")}>{children}</span>;
}
