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
  /** "Výslovnosť · 5 min" (not shown once done) */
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
 * "Od logopéda" (SPEC §4 "Therapist card"): ONLY rendered when a therapist is linked (code in Profil). Initials
 * avatar, name, "Plán" link, the therapist's note as one Fraunces quote (max 2 lines), today's plan as tiles
 * (a 156 px shelf on mobile, stacked rows on desktop). Done = a check and "Dnes", no ratio, no badge.
 */
export function HomeTherapistCard({
  name,
  note,
  tiles,
  weekDone,
  unread,
  unreadLabel,
}: {
  name: string;
  note?: string | null;
  tiles: PlanTile[];
  weekDone: boolean;
  unread: number;
  unreadLabel?: string;
}) {
  const tv = useTranslations("evV2.home");
  return (
    <Card as="section" pad className="v2h-ther" aria-labelledby="home-ther">
      <div className="v2h-ther__head">
        <InitialsAvatar name={name} />
        <div className="v2h-ther__who">
          <h2 id="home-ther" className="v2-card-title">
            {tv("therapist")}
          </h2>
          <p className="v2-cap">{name}</p>
        </div>
        <Link href="/app/plan" className="v2-link">
          {tv("therapistPlan")}
          <V2Icon name="chevR" size="xs" />
        </Link>
      </div>
      {note?.trim() && <p className="v2h-ther__quote">{note.trim()}</p>}
      {tiles.length > 0 ? (
        <div className="v2h-shelf-p">{tiles.map((p) => <Tile key={p.id} tile={p} />)}</div>
      ) : (
        <p className="v2-small">{weekDone ? tv("therapistWeekDone") : tv("therapistNoPlan")}</p>
      )}
      {unread > 0 && unreadLabel && (
        <Link href="/app/profile/messages" className="v2-link v2h-ther__msg">
          <span className="v2-dot v2h-ther__dot" aria-hidden="true" />
          {unreadLabel}
        </Link>
      )}
    </Card>
  );
}
