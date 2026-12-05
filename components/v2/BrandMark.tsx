import { MARK_SVG_INNER } from "@/lib/v2/art";

/**
 * The Evolvea app icon at 30 px (rounded square, the icon blue with the two cream children and the amber bulb)
 * + optional wordmark. Static brand art; `onBlue` adds the white ring for the brand panel.
 */
export function BrandMark({ name, onBlue, className }: { name?: string; onBlue?: boolean; className?: string }) {
  return (
    <span className={["v2-brand", onBlue && "v2-brand--on-blue", className].filter(Boolean).join(" ")}>
      <svg className="v2-brand__mark" viewBox="0 0 1024 1024" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: MARK_SVG_INNER }} />
      {name}
    </span>
  );
}
