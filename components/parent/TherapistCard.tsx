import { useTranslations } from "next-intl";
import { Button } from "@/components/ds";
import { Card } from "@/components/v2/Card";
import { InitialsAvatar } from "@/components/v2/Avatars";
import { V2Icon } from "@/components/v2/V2Icon";

/**
 * The therapist card of Profil — shown only once a speech therapist is connected (SPEC §4): initials, the name,
 * "Prepojené od 2. júla" (or "Logopéd" when the day is unknown) and two outline actions, "Napísať" (the messages live
 * under Profil) with the unread count, and "Plán" when the therapist has prepared one. The messages themselves stay
 * in Správy.
 */
export function ProfileTherapistCard({
  name,
  since,
  unread,
  planHref,
}: {
  name: string;
  /** "2. júla" — the day the family was connected; null when unknown */
  since: string | null;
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
