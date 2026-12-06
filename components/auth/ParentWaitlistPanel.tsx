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
      <span className="sc-bulb" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 22 22" fill="none" stroke="#8a5a0b" strokeWidth="1.6" strokeLinecap="round">
          <path d="M7.2 13a3.8 3.8 0 1 1 7.6 0c0 1.2-.6 1.9-1.2 2.7H8.4c-.6-.8-1.2-1.5-1.2-2.7Z" fill="#f4c25a" />
          <path d="M9 19h4M11 2.5v2M4.6 5.1 6 6.5M17.4 5.1 16 6.5" />
        </svg>
      </span>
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
