import "@/styles/signup-closed.css";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ds";

/**
 * Shown on /register for the parent role while parent sign-up is closed
 * (lib/signup.ts): parents join the waiting list on the homepage instead.
 */
export default function ParentWaitlistPanel({ therapistNote = false }: { therapistNote?: boolean }) {
  const t = useTranslations("evAuth.register");
  return (
    <section className="sc-panel" aria-labelledby="sc-title">
      <p className="sc-kicker">{t("closedKicker")}</p>
      <h2 id="sc-title" className="t-large sc-title">
        {t("closedTitle")}
      </h2>
      <p className="t-body sc-lead">{t("closedLead")}</p>
      <Button href="/#zoznam" block className="sc-cta">
        {t("closedCta")}
      </Button>
      {therapistNote && <p className="t-foot t-soft sc-note">{t("closedNote")}</p>}
    </section>
  );
}
