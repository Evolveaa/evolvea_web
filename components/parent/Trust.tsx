import Link from "next/link";
import { useTranslations } from "next-intl";
import { V2Icon } from "@/components/v2";
import { CONTACT_EMAIL, TEAM } from "@/lib/trust";
import { METHOD_HREF } from "@/lib/v2/routes";

/**
 * The one quiet trust line of the parent area: "Postavené na výskume · Údaje v EÚ". With
 * `href` the whole line links to Ako to funguje; without it (onboarding, where the page itself is the context) it is
 * plain text.
 */
export function TrustLine({ href, className }: { href?: string; className?: string }) {
  const t = useTranslations("evV2.trust");
  const cls = ["v2-trust", className].filter(Boolean).join(" ");
  const inner = (
    <>
      <V2Icon name="lock" size="xs" />
      <span>{t("line")}</span>
      {href && <V2Icon name="chevR" size="xs" />}
    </>
  );
  return href ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <p className={cls}>{inner}</p>
  );
}

/** Foot of Cvičenia: the trust line, linking to Ako to funguje. */
export function TrustFoot() {
  return (
    <footer className="v2-trust-foot">
      <TrustLine href={METHOD_HREF} />
    </footer>
  );
}

/** "Kto stojí za Evolveou": the people (when the owner has supplied them) and the contact. */
export function WhoBlock() {
  const t = useTranslations("evV2.trust");
  // "Kto stojí za Evolveou" promises people: it appears only once TEAM names them; until then the block is "O Evolvei"
  const named = TEAM.length > 0;
  return (
    <section className="v2-who-block" aria-labelledby="who-h">
      <h2 id="who-h" className="v2-title">
        {named ? t("whoTitle") : t("aboutTitle")}
      </h2>
      <p className="v2-body">{named ? t("whoBody") : t("aboutBody")}</p>
      {TEAM.length > 0 && (
        <ul className="v2-who-block__team">
          {TEAM.map((p) => (
            <li key={p.name}>
              <b>{p.name}</b>
              <span className="v2-cap">{p.role}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="v2-small">
        {t("contact")}{" "}
        <a className="v2-link v2-who-block__mail" href={`mailto:${CONTACT_EMAIL}`}>
          {CONTACT_EMAIL}
        </a>
      </p>
    </section>
  );
}
