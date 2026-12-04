import { useTranslations } from "next-intl";
import type { CSSProperties, ReactNode } from "react";

/**
 * Static loading placeholders (route loading.tsx). Plain --fill blocks: no
 * shimmer, no pulse — nothing moves by itself (DESIGN rule 4).
 */
export function Skeleton({
  width = "100%",
  height,
  kind = "text",
  className,
  style,
}: {
  width?: number | string;
  height?: number | string;
  /** text 14 · title 30 · block (radius 14) · card (radius 20) */
  kind?: "text" | "title" | "block" | "card";
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      className={["ds-skel", `ds-skel--${kind}`, className].filter(Boolean).join(" ")}
      style={{ width, height, ...style }}
      aria-hidden="true"
    />
  );
}

/** Live region wrapper: screen readers hear "Načítava sa…" once. */
export function SkeletonFrame({ children, className }: { children: ReactNode; className?: string }) {
  const t = useTranslations("ev");
  return (
    <div role="status" aria-live="polite" className={className}>
      <span className="visually-hidden">{t("common.loading")}</span>
      {children}
    </div>
  );
}

/** A group of placeholder rows (title + meta), like a DS list group. */
export function SkeletonRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="group group--dividers ds-skel-rows" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="ds-skel-row">
          <Skeleton width={`${58 - ((i * 13) % 20)}%`} height={16} />
          <Skeleton width={`${36 + ((i * 7) % 14)}%`} height={12} />
        </div>
      ))}
    </div>
  );
}

/** Tab-screen placeholder: foot line, large title, a card and two row groups. */
export function ScreenSkeleton({ card = true }: { card?: boolean }) {
  return (
    <SkeletonFrame className="ds-skel-screen">
      <div className="ds-skel-stack">
        <Skeleton width={96} height={12} />
        <Skeleton kind="title" width="46%" />
      </div>
      {card && <Skeleton kind="card" height={156} style={{ marginTop: 18 }} />}
      <Skeleton width={140} height={14} style={{ margin: "30px 0 12px" }} />
      <SkeletonRows rows={3} />
      <Skeleton width={120} height={14} style={{ margin: "30px 0 12px" }} />
      <SkeletonRows rows={2} />
    </SkeletonFrame>
  );
}

/** Player placeholder: top bar line, overline, a few reading lines, the dock button. */
export function PlayerSkeleton() {
  return (
    <SkeletonFrame className="l-screen">
      <div className="l-column l-column--player l-column--read ds-skel-player">
        <Skeleton height={3} style={{ marginTop: 34 }} />
        <div className="ds-skel-stack" style={{ marginTop: 26 }}>
          <Skeleton width={120} height={12} />
          <Skeleton kind="title" width="72%" />
          <Skeleton width="94%" height={18} style={{ marginTop: 14 }} />
          <Skeleton width="88%" height={18} />
          <Skeleton width="91%" height={18} />
          <Skeleton width="64%" height={18} />
        </div>
      </div>
      <div className="l-grow" />
      <div className="dock" aria-hidden="true">
        <div className="dock__inner">
          <Skeleton kind="block" height={52} />
        </div>
      </div>
    </SkeletonFrame>
  );
}
