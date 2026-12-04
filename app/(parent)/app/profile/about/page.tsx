import "@/styles/ds/screens/about.css";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Group, Note, NumberedStep, SectionHeader, TierGlyph } from "@/components/ds";
import { MethodologySources, ResearchPillars } from "@/components/parent/AboutSheets";
import { BackLink } from "@/components/parent/BackLink";
import { loadConversationAbout } from "@/lib/conversation/content";
import { DOMAIN_METHOD, METHODOLOGY_SOURCES } from "@/lib/exercises/methodology";
import { DOMAINS } from "@/lib/exercises/types";
import { QTYPES, TIERS } from "@/lib/conversation/types";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ev");
  return { title: `${t("about.title")} · Evolvea` };
}

/**
 * O metóde (REDESIGN §1.7, DS §8.6): the new app's About folded together with
 * the old Metodika (#metodika) and the web privacy text (#sukromie).
 * Sub-screen of Profil (tab bar kept).
 */
export default async function AboutPage() {
  const locale = await getLocale();
  const [t, tp, td, about] = await Promise.all([
    getTranslations("ev"),
    getTranslations("evParent"),
    getTranslations("domains"),
    loadConversationAbout(locale),
  ]);
  // the methodology canon is written in Slovak (citations kept verbatim across locales)
  const skLang = locale === "sk" ? undefined : "sk";
  const methodDomains = DOMAINS.filter((d) => DOMAIN_METHOD[d]);

  return (
    <div className="about pa-screen-end">
      <div className="pa-subhead">
        <BackLink href="/app/profile" label={tp("back.profile")} />
        <h1 className="t-large pa-title">{t("about.title")}</h1>
        <p className="t-body t-soft pa-lead">{about.intro}</p>
      </div>

      <SectionHeader id="about-how" title={t("about.howItWorks")} />
      <Group list labelledBy="about-how">
        {about.howItWorks.map((s, i) => (
          <NumberedStep key={i} n={i + 1} title={s.title} description={s.body} />
        ))}
      </Group>

      <SectionHeader id="about-tiers" title={t("about.tiersLabel")} />
      <p className="t-callout t-soft about__lead">{t("about.tiers.intro")}</p>
      <Group list labelledBy="about-tiers">
        {TIERS.map((k) => (
          <li key={k} className="about-tier">
            <TierGlyph tier={k} />
            <span className="about-tier__text">
              <span className="t-row">{t(`tier.${k}.name`)}</span>
              <span className="t-callout t-soft">{t(`tier.${k}.hint`)}</span>
            </span>
          </li>
        ))}
      </Group>

      <SectionHeader id="about-qtypes" title={t("about.qtypes")} />
      <Group list labelledBy="about-qtypes">
        {QTYPES.map((k) => (
          <li key={k} className="about-qtype">
            <span className="t-row">{t(`qtype.${k}.name`)}</span>
            <span className="t-callout t-soft">{t(`qtype.${k}.desc`)}</span>
          </li>
        ))}
      </Group>

      <SectionHeader id="about-research" title={t("about.research")} />
      <ResearchPillars pillars={about.pillars} references={about.references} />

      <SectionHeader id="about-principles" title={t("about.principles")} />
      <Note>
        <div className="about-principles">
          {about.principles.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </Note>

      <section id="metodika" className="about-anchor" aria-labelledby="about-metodika">
        <SectionHeader id="about-metodika" title={tp("about.metodika")} />
        <p className="t-callout t-soft about__lead">{tp("about.metodikaLead")}</p>
        <Group list labelledBy="about-metodika">
          {methodDomains.map((d) => (
            <li key={d} className="about-qtype">
              <span className="t-row">{td(d)}</span>
              <span className="t-callout" lang={skLang}>
                {DOMAIN_METHOD[d].work}
              </span>
              <span className="t-foot t-soft" lang={skLang}>
                {DOMAIN_METHOD[d].authors}
              </span>
            </li>
          ))}
        </Group>
        <MethodologySources label={tp("about.metodikaSources")} sources={METHODOLOGY_SOURCES} lang={skLang} />
      </section>

      <section id="sukromie" className="about-anchor" aria-labelledby="about-privacy">
        <SectionHeader id="about-privacy" title={tp("about.privacy")} />
        <Note icon="lock">{about.privacy}</Note>
      </section>

      <p className="t-foot t-soft about__disclaimer">{about.disclaimer}</p>
    </div>
  );
}
