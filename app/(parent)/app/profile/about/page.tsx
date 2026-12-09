import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Chevron, Ic, Mark } from "@/components/ios/ui";
import { loadConversationAbout } from "@/lib/conversation/content";
import { TIERS } from "@/lib/conversation/types";
import { CONTACT_EMAIL } from "@/lib/trust";
import { PRIVACY_HREF } from "@/lib/v2/routes";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evV2");
  return { title: `${t("nav.method")} · Evolvea` };
}

/** Year of a reference ("Whitehurst … (1988). …"): the first (YYYY) in the citation. */
const refYear = (ref: string) => /\((\d{4})\)/.exec(ref)?.[1] ?? "";

/**
 * Ako to funguje: a sub-page of Profil in plain inset groups. The four steps of a question, the three answer levels
 * (the same marks and names as in the player), what the method stands on (the key sources: author, year, what they are
 * for), the privacy line and the contact. No illustrations, no accordions.
 */
export default async function MethodPage() {
  const locale = await getLocale();
  const [t, tv, tp, about] = await Promise.all([
    getTranslations("ev"),
    getTranslations("evV2"),
    getTranslations("evParent"),
    loadConversationAbout(locale),
  ]);
  const keySources = about.pillars.flatMap((p, i) => {
    const r = p.refs[0];
    return r ? [{ n: i + 1, author: tv(`method.src.${r}`), year: refYear(about.references[r - 1] ?? ""), name: tv(`method.pillarName${i + 1}`), topic: tv(`method.pillar${i + 1}`) }] : [];
  });

  return (
    <div className="ap-page ap-page--tabs">
      <div className="ap-top" />
      <nav className="ap-nav" aria-label={tp("back.profile")}>
        <Link href="/app/profile" className="ap-back">
          <Ic.chevL />
          {tp("back.profile")}
        </Link>
      </nav>
      <h1 className="ap-large" style={{ padding: "4px 4px 8px" }}>
        {tv("nav.method")}
      </h1>
      <p className="ap-body ap-sec" style={{ padding: "0 4px" }}>
        {tv("method.lede")}
      </p>

      <div className="ap-sp" />
      <h2 className="ap-gh">{tv("method.stepsLabel")}</h2>
      <ol className="ap-group">
        {about.howItWorks.slice(0, 4).map((s, i) => (
          <li key={i} className="ap-row ap-row--static" style={{ ["--inset" as string]: "52px" }}>
            <span className="ap-state ap-state--todo ap-foot" style={{ fontWeight: 600, color: "var(--accent)", borderColor: "var(--accent-tint)", background: "var(--accent-tint)" }} aria-hidden="true">
              {i + 1}
            </span>
            <span className="ap-grow">
              <span className="ap-headline" style={{ display: "block" }}>
                {s.title}
              </span>
              <span className="ap-sub ap-sec" style={{ display: "block" }}>
                {tv(`method.step${i + 1}`)}
              </span>
            </span>
          </li>
        ))}
      </ol>

      <div className="ap-sp" />
      <h2 className="ap-gh">{t("about.tiersLabel")}</h2>
      <ul className="ap-group">
        {TIERS.map((k) => (
          <li key={k} className="ap-row ap-row--static" style={{ ["--inset" as string]: "42px" }}>
            <Mark tier={k} />
            <span className="ap-grow">
              <span className="ap-headline" style={{ display: "block" }}>
                {t(`tier.${k}.short`)}
              </span>
              <span className="ap-sub ap-sec" style={{ display: "block" }}>
                {t(`tier.${k}.hint`)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="ap-gf">{tv("tiers.caption")}</p>

      <div className="ap-sp" />
      <h2 className="ap-gh" id="vyskum">
        {tv("ios.sourcesTitle")}
      </h2>
      <ul className="ap-group">
        {keySources.map((k) => (
          <li key={k.n} className="ap-row ap-row--static">
            <span className="ap-grow">
              <span className="ap-headline" style={{ display: "block" }}>
                {k.name}
              </span>
              <span className="ap-sub ap-sec" style={{ display: "block" }}>
                {k.topic} · {k.author} {k.year}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="ap-gf">{tv("trust.line")}</p>

      <div className="ap-sp" />
      <h2 className="ap-gh">{tv("trust.aboutTitle")}</h2>
      <div className="ap-group">
        <p className="ap-row ap-row--static ap-body">{tv("trust.aboutBody")}</p>
        <Link href={PRIVACY_HREF} className="ap-row">
          <span className="ap-grow">{tv("ios.myData")}</span>
          <Chevron />
        </Link>
        <a href={`mailto:${CONTACT_EMAIL}`} className="ap-row">
          <span className="ap-grow">{tv("trust.contact")}</span>
          <span className="ap-val">{CONTACT_EMAIL}</span>
        </a>
      </div>
      <p className="ap-gf">{about.disclaimer}</p>
    </div>
  );
}
