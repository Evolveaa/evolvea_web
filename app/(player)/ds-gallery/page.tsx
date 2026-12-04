import type { Metadata } from "next";
import Gallery from "./Gallery";

/**
 * TEMPORARY design-system gallery for screenshots (docs/REDESIGN.md §6.2 P1).
 * Lives in the (player) group: no auth layout, not gated by proxy.ts.
 * P8 deletes this route.
 *
 *   /ds-gallery                 parent shell (4 tabs, unread dot)
 *   /ds-gallery?shell=wide      therapist shell (rail sublabel, footer aside, wide column)
 *   /ds-gallery?shell=none      no navigation
 *   &open=sheet|dialog|toast    open an overlay on load
 *   &part=forms|lists|…         render one part only (for focused screenshots)
 */
export const metadata: Metadata = { title: "Evolvea · DS gallery", robots: { index: false, follow: false } };

export default async function DsGalleryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const shell = one(sp.shell);
  return (
    <Gallery
      shell={shell === "wide" || shell === "none" ? shell : "parent"}
      open={one(sp.open) ?? null}
      part={one(sp.part) ?? null}
    />
  );
}
