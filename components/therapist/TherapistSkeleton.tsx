import { Skeleton, SkeletonFrame, SkeletonRows } from "@/components/ds";

/**
 * Therapist screens (dashboard / family detail / library): static DS placeholders
 * (no shimmer, DESIGN rule 4) shown by the route loading.tsx while the page streams in.
 * Title + lede, a stat strip and two row groups, mirroring the real layout.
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
