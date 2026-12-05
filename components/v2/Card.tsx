import Link from "next/link";
import type { HTMLAttributes, ReactNode } from "react";
import { areaFamily, type AreaOrDomain } from "@/lib/v2/areas";

export type CardTone = "default" | "flat" | "raised" | "hero" | "outline" | "tile";

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  as?: "div" | "section" | "article" | "aside" | "li";
  /** default = `--sh-1`; flat = 1px ring (quiet tiles); raised = `--sh-2`; hero = r24 + raised; outline = 1px rule, no fill; tile = r16 on paper */
  tone?: CardTone;
  /** inner padding 22 (26 on desktop) */
  pad?: boolean;
  /** binds `--a-tint/--a-ink/--a-mark` for the children (area or legacy domain) */
  area?: AreaOrDomain;
  /** renders an internal link (next/link) instead of a div: pressed = scale .98 */
  href?: string;
  children?: ReactNode;
}

/** Surface card (SPEC §4). Radius 20, `--card` fill, elevation by tone; dark = 1px ring, no shadow. */
export function Card({ as: Tag = "div", tone = "default", pad, area, href, className, children, ...rest }: CardProps) {
  const cls = [
    "v2-card",
    tone !== "default" && `v2-card--${tone}`,
    pad && "v2-card--pad",
    area && `a-${areaFamily(area)}`,
    className,
  ]
    .filter(Boolean)
    .join(" ");
  if (href) {
    return (
      <Link href={href} className={cls} {...(rest as Record<string, unknown>)}>
        {children}
      </Link>
    );
  }
  return (
    <Tag className={cls} {...rest}>
      {children}
    </Tag>
  );
}

/** Card header row: a title and one quiet caption or link on the right. */
export function CardHeader({ children }: { children: ReactNode }) {
  return <div className="v2-card-h">{children}</div>;
}
