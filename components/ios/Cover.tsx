import { conversationSlug } from "@/lib/v2/areas";
import type { AreaKind } from "./ui";

/**
 * The picture of one conversation: a full-colour scene (`public/illustrations/v2/scene/cv-NN.svg`, 480 × 360) that fills
 * its frame. No text in the drawing, so every language shares it; the title next to it is the name, so it is decorative.
 * `priority` = above the fold (today card, detail): loaded at once, the shelves load as they come into view.
 */
export function ApCover({ area, n, priority, className }: { area: AreaKind; n: number; priority?: boolean; className?: string }) {
  return (
    <span className={["ap-cover", `ap-cover--${area}`, className].filter(Boolean).join(" ")} aria-hidden="true">
      {/* a static SVG: nothing for next/image to optimise */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/illustrations/v2/scene/${conversationSlug(n)}.svg`} alt="" width={480} height={360} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" className="ap-cover__img" draggable={false} />
    </span>
  );
}
