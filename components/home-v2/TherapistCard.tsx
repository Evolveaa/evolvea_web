import Link from "next/link";
import { useTranslations } from "next-intl";
import { AreaMark, Card, InitialsAvatar, V2Icon } from "@/components/v2";
import type { AreaOrDomain } from "@/lib/v2/areas";
import { areaClass } from "@/components/v2/Area";

export interface PlanTile {
  id: string;
  href: string;
  title: string;
  area: AreaOrDomain;
  /** the duration only, "5 min" (not shown once done; the icon already says the area) */
  meta: string;
  done: boolean;
  lang?: string;
}

function Tile({ tile }: { tile: PlanTile }) {
  const tv = useTranslations("evV2.home");
  return (
    <Link href={tile.href} className={["v2h-ptile", areaClass(tile.area), tile.done && "v2h-ptile--done"].filter(Boolean).join(" ")}>
      <AreaMark area={tile.area} size="s" />
      <span className="v2-card-title v2h-ptile__title" lang={tile.lang}>
        {tile.title}
      </span>
      {tile.done ? (
        <span className="v2h-ptile__st">
          <V2Icon name="check" size="xs" />
          {tv("therapistDone")}
        </span>
      ) : (
        <span className="v2h-ptile__st">
          <span>{tile.meta}</span>
        </span>
      )}
    </Link>
  );
}

/**
 * The therapist's card on Cvičenia (SPEC §4 "Therapist card"): ONLY rendered when a therapist is linked (code in
 * Profil). The therapist's name with initials, the "Plán" link, today's plan items as tiles (a 156 px shelf on
 * mobile, stacked rows on desktop; the next item is the hero, never a tile) and, when there is one, a one-line status
 * ("no plan yet", "enough for today", "the whole plan is done"). Done = a check and "Dnes", no ratio, no badge. The
 * therapist's note lives on the plan page, in full.
 */
export function HomeTherapistCard({
  name,
  tiles,
  status,
  unread,
  unreadLabel,
}: {
  name: string;
  tiles: PlanTile[];
  status?: string;
  unread: number;
  unreadLabel?: string;
}) {
  const tv = useTranslations("evV2.home");
  return (
    <Card as="section" pad className="v2h-ther" aria-labelledby="home-ther">
      <div className="v2h-ther__head">
        <InitialsAvatar name={name} />
        <h2 id="home-ther" className="v2-card-title v2h-ther__who">
          {name}
        </h2>
        <Link href="/app/plan" className="v2-link">
          {tv("therapistPlan")}
          <V2Icon name="chevR" size="xs" />
        </Link>
      </div>
      {tiles.length > 0 && <div className="v2h-shelf-p">{tiles.map((p) => <Tile key={p.id} tile={p} />)}</div>}
      {status && <p className="v2-small">{status}</p>}
      {unread > 0 && unreadLabel && (
        <Link href="/app/profile/messages" className="v2-link v2h-ther__msg">
          <span className="v2-dot v2h-ther__dot" aria-hidden="true" />
          {unreadLabel}
        </Link>
      )}
    </Card>
  );
}
