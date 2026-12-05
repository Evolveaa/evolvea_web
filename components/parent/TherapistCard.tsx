import { useTranslations } from "next-intl";
import { Button } from "@/components/ds";
import { Card } from "@/components/v2/Card";
import { InitialsAvatar } from "@/components/v2/Avatars";
import { V2Icon } from "@/components/v2/V2Icon";

/**
 * The therapist card of Profil — shown only once a speech therapist is connected (SPEC §4): initials, the name,
 * "Logopéd · prepojení od 12. 11.", the last note as a quiet bubble and two outline actions, "Napísať" (the messages
 * live under Profil) with the unread count, and "Plán" when the therapist has prepared one.
 */
export function ProfileTherapistCard({
  name,
  since,
  note,
  unread,
  planHref,
}: {
  name: string;
  /** "12. 11." — the day the family was connected; null when unknown */
  since: string | null;
  /** the therapist's latest message, as text */
  note: string | null;
  unread: number;
  planHref: string | null;
}) {
  const t = useTranslations("evParent.profile.therapistCard");
  return (
    <Card as="section" tone="default" pad className="v2-pf-therapist" aria-labelledby="pf-th-name">
      <div className="v2-pf-who">
        <InitialsAvatar name={name} size="m" />
        <div className="v2-pf-who__txt">
          <h2 className="v2-title" id="pf-th-name">
            {name}
          </h2>
          <p className="v2-cap">{since ? t("since", { date: since }) : t("role")}</p>
        </div>
      </div>
      {note && (
        <p className="v2-pf-bubble">
          <span className="visually-hidden">{t("lastNote")}: </span>
          <span className="v2-pf-bubble__t">{note}</span>
        </p>
      )}
      <div className="v2-pf-acts">
        <Button href="/app/profile/messages" variant="secondary" size="small" block={false}>
          <V2Icon name="chat" size="s" />
          {t("write")}
          {unread > 0 && (
            <span className="v2-pf-count">
              <span aria-hidden="true">{unread}</span>
              <span className="visually-hidden">{t("unread", { n: unread })}</span>
            </span>
          )}
        </Button>
        {planHref && (
          <Button href={planHref} variant="secondary" size="small" block={false}>
            <V2Icon name="plan" size="s" />
            {t("plan")}
          </Button>
        )}
      </div>
    </Card>
  );
}
