"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { V2Icon } from "@/components/v2/V2Icon";
import type { V2IconName } from "@/lib/v2/art";

/**
 * One row of the Profil cards (SPEC §4 Profil): a 38 px tile with an icon, a label with an optional one-line caption,
 * and either a value + chevron (opens a sheet or a page), an inline control (segmented, switch), or nothing (an
 * action). Min height 64, the whole row is the touch target; rows are separated by a hairline inside their card.
 */
export function ProfileRow({
  icon,
  label,
  caption,
  value,
  onClick,
  href,
  control,
  tone,
  busy,
  tint,
  labelId,
}: {
  icon: V2IconName;
  label: ReactNode;
  caption?: ReactNode;
  value?: ReactNode;
  onClick?: () => void;
  href?: string;
  /** inline control instead of value + chevron; receives the id of the label for `aria-labelledby` */
  control?: ReactNode | ((labelId: string) => ReactNode);
  tone?: "danger";
  busy?: boolean;
  /** accent tile (the "Ako to funguje" link) */
  tint?: boolean;
  labelId?: string;
}) {
  const lid = labelId ?? `pf-${String(icon)}-l`;
  const cls = ["v2-pf-row", tone === "danger" && "v2-pf-row--danger", control != null && "v2-pf-row--ctl", busy && "is-pending"].filter(Boolean).join(" ");
  const head = (
    <>
      <span className={["v2-pf-tile", tint && "v2-pf-tile--accent"].filter(Boolean).join(" ")} aria-hidden="true">
        <V2Icon name={icon} />
      </span>
      <span className="v2-pf-row__txt">
        <span className="v2-pf-row__label" id={lid}>
          {label}
        </span>
        {caption != null && <span className="v2-cap">{caption}</span>}
      </span>
    </>
  );
  if (control != null) {
    return (
      <div className={cls}>
        {head}
        <span className="v2-pf-row__ctl">{typeof control === "function" ? control(lid) : control}</span>
      </div>
    );
  }
  const trail = (
    <span className="v2-pf-row__val">
      {value != null && <span className="v2-pf-row__vt">{value}</span>}
      {(href || (onClick && tone !== "danger" && value != null)) && <V2Icon name="chevR" size="s" />}
    </span>
  );
  if (href) {
    return (
      <Link href={href} className={cls}>
        {head}
        {trail}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick} aria-busy={busy || undefined}>
      {head}
      {trail}
    </button>
  );
}
