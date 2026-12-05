import { ICONS, type V2IconName } from "@/lib/v2/art";

export type V2IconSize = "xs" | "s" | "m" | "l" | "xl";

/**
 * Design v2 icon (SPEC §5): 24 grid, 1.6 stroke (1.4 at 30, 1.25 at 44), round caps and
 * joins, currentColor, decorative. Sizes: xs 15 · s 18 · m 22 (default) · l 30 · xl 44.
 * The paths are the static constants of lib/v2/art.ts, not user input.
 */
export function V2Icon({ name, size = "m", className }: { name: V2IconName; size?: V2IconSize; className?: string }) {
  return (
    <svg
      className={["v2-ic", size !== "m" && `v2-ic--${size}`, className].filter(Boolean).join(" ")}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  );
}
