import { ScreenSkeleton } from "@/components/ds";

/** Static placeholder while a parent screen loads (no shimmer, DESIGN rule 4). */
export default function Loading() {
  return <ScreenSkeleton />;
}
