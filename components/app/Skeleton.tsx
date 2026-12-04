import { getTranslations } from "next-intl/server";
import { Skeleton, SkeletonFrame, SkeletonRows } from "@/components/ds";

/**
 * Loading skeletons shown instantly on navigation (via route loading.tsx).
 * They render client-side the moment a link is clicked — zero data fetching,
 * zero DB reads — while the destination server component streams in.
 *
 * Shapes mirror the real layout so the swap to content feels seamless.
 */

function Line({ w = "100%", h = 14, mt }: { w?: string | number; h?: number; mt?: number }) {
  return <span className="sk sk-line" style={{ width: w, height: h, marginTop: mt }} aria-hidden="true" />;
}

function Rows({ n = 3 }: { n?: number }) {
  return (
    <div className="sk-rows" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="sk-row">
          <span className="sk sk-tile" />
          <span className="sk-row-body">
            <Line w="55%" />
            <Line w="38%" h={10} mt={8} />
          </span>
        </div>
      ))}
    </div>
  );
}

/** Live-region wrapper so screen readers announce the load. */
async function Frame({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("common");
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{t("loading")}</span>
      {children}
    </div>
  );
}

/** Parent screens (home / plan / progress / messages). */
export async function ParentSkeleton() {
  return (
    <Frame>
      <Line w="55%" h={26} />
      <Line w="35%" h={12} mt={10} />
      <div className="sk sk-hero" aria-hidden="true" />
      <Line w="28%" h={11} mt={4} />
      <div style={{ marginTop: "0.9rem" }}>
        <Rows n={3} />
      </div>
    </Frame>
  );
}

/**
 * Therapist screens (dashboard / family detail / library): DS placeholders —
 * title + lede, a stat strip and two row groups, static (no shimmer).
 * Renders inside the therapist DsRoot, so it needs no legacy CSS.
 */
export function TherapistSkeleton() {
  return (
    <SkeletonFrame className="tp-skel">
      <Skeleton kind="title" width="34%" height={36} />
      <Skeleton width="56%" height={14} style={{ marginTop: 12 }} />
      <Skeleton kind="block" height={76} style={{ marginTop: 28 }} />
      <Skeleton width={160} height={14} style={{ margin: "30px 0 12px" }} />
      <SkeletonRows rows={3} />
      <Skeleton width={120} height={14} style={{ margin: "30px 0 12px" }} />
      <SkeletonRows rows={2} />
    </SkeletonFrame>
  );
}

/** Full-screen exercise player. */
export async function PlayerSkeleton() {
  const t = await getTranslations("common");
  return (
    <div className="player-wrap" role="status" aria-live="polite">
      <span className="sr-only">{t("loading")}</span>
      <div className="player-top">
        <span className="sk" style={{ width: 44, height: 44, borderRadius: "50%" }} aria-hidden="true" />
      </div>
      <div className="sk-player" aria-hidden="true">
        <span className="sk sk-player-tile" />
        <span className="sk sk-line" style={{ width: "60%", height: 22 }} />
        <span className="sk sk-line" style={{ width: "40%", height: 12 }} />
        <span className="sk sk-player-card" />
        <span className="sk sk-player-btn" />
      </div>
    </div>
  );
}
