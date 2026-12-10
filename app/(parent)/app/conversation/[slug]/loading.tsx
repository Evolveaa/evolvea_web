import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Ic } from "@/components/ios/ui";

/** The detail while the server renders it: the real back bar at once, then the shape of the header (no grey boxes, no flash). */
export default async function Loading() {
  const tp = await getTranslations("evParent");
  return (
    <div className="ap-page ap-page--bar" aria-busy="true">
      <nav className="ap-nav ap-nav--bar" aria-label={tp("back.exercises")}>
        <Link href="/app" className="ap-back">
          <Ic.chevL />
          {tp("back.exercises")}
        </Link>
      </nav>
      <div style={{ paddingTop: 6 }}>
        <span className="ap-area ap-area--60 ap-sk" />
        <i className="ap-sk ap-sk--title" />
        <i className="ap-sk ap-sk--line" />
        <i className="ap-sk ap-sk--box" />
      </div>
    </div>
  );
}
