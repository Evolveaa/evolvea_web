import { NavBack } from "@/components/ios/NavBack";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Ic, Mark } from "@/components/ios/ui";
import { ContactRow } from "@/components/parent/ContactRow";
import { loadConversationAbout } from "@/lib/conversation/content";
import { TIERS } from "@/lib/conversation/types";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evV2");
  return { title: `${t("nav.method")} · Evolvea` };
}

/** Year of a reference ("Whitehurst … (1988). …"): the first (YYYY) in the citation. */
const refYear = (ref: string) => /\((\d{4})\)/.exec(ref)?.[1] ?? "";

/**
 * Ako to funguje: a sub-page of Profil. The core idea (guess, try, compare), then plain inset groups: the four steps of a question, the three answer levels
 * (the same marks and names as in the player), what the method stands on (the key sources: author, year, what they are
 * for, all references behind one row) and the contact.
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
      <NavBack href="/app/profile" label={tp("back.profile")} title={tv("nav.method")} />
      <h1 className="ap-large ap-page-title">
        {tv("nav.method")}
      </h1>
      <p className="ap-body ap-sec ap-lede-line">
        {tv("method.lede")}
      </p>

      <section className="ap-core" aria-labelledby="ap-core-t">
        <p className="ap-core__k">{tv("method.core")}</p>
        <h2 id="ap-core-t" className="ap-title2">
          {tv("method.coreTitle")}
        </h2>
        <ol className="ap-core__cycle">
          {([1, 2, 3] as const).map((i) => (
            <li key={i}>{tv(`method.cycle${i}`)}</li>
          ))}
        </ol>
        <p className="ap-sub">{about.pillars[3]?.body}</p>
      </section>

      <div className="ap-sp" />
      <h2 className="ap-gh">{tv("method.stepsLabel")}</h2>
      <ol className="ap-group">
        {about.howItWorks.slice(0, 4).map((s, i) => (
          <li key={i} className="ap-row ap-row--static" style={{ ["--inset" as string]: "52px" }}>
            <span className="ap-stepnum" aria-hidden="true">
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
      <p className="ap-gf">{tv("ios.tiersCaption")}</p>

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
      <div className="ap-sp-s" />
      <details className="ap-group ap-more">
        <summary className="ap-row">
          <span className="ap-grow">{tv("method.allSources")}</span>
          <span className="ap-chev" aria-hidden="true">
            <Ic.chevR />
          </span>
        </summary>
        <ul className="ap-more__refs">
          {about.references.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </details>

      <div className="ap-sp" />
      <div className="ap-group">
        <ContactRow label={tv("trust.contactRow")} value />
      </div>
      <p className="ap-gf">{tp("profile.disclaimer")}</p>
    </div>
  );
}
