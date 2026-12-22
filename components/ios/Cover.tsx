import { ArtSvg, coverMark } from "@/components/v2/Art";
import type { AreaKind } from "./ui";

/** The drawing of one conversation on its area colour. `solid` = white lines on the deep colour (hero), else the soft tile. */
export function ApCover({ area, n, solid, className }: { area: AreaKind; n: number; solid?: boolean; className?: string }) {
  const art = coverMark(n);
  return (
    <span className={["ap-cover", `ap-cover--${area}`, solid && "ap-cover--solid", className].filter(Boolean).join(" ")} aria-hidden="true">
      {art && <ArtSvg art={art} className="ap-cover__art" />}
    </span>
  );
}
