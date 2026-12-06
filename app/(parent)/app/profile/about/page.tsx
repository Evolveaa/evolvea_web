import "@/styles/ds/screens/about.css";
import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { MethodCollapse } from "@/components/parent/MethodCollapse";
import { MethodQTypes, type QTypeItem } from "@/components/parent/MethodQTypes";
import { MethodologySources, ReferencesBadge } from "@/components/parent/MethodSources";
import {
  AreaMark,
  AuthorChips,
  Card,
  DisplayTitle,
  MethodPictogram,
  Numeral,
  PrivacyTiles,
  SectionHead,
  SectionLabel,
  Sphere,
  V2Icon,
  V2TierGlyph,
  type AreaKey,
  type MethodArtName,
} from "@/components/v2";
import { loadConversationAbout } from "@/lib/conversation/content";
import { QTYPES, TIERS } from "@/lib/conversation/types";
import { getActiveChild } from "@/lib/data/parent";
import { DOMAIN_METHOD, METHODOLOGY_SOURCES } from "@/lib/exercises/methodology";
import { DOMAINS } from "@/lib/exercises/types";
import type { V2IconName } from "@/lib/v2/art";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evV2");
  return { title: `${t("nav.method")} · Evolvea` };
}

/** non-production only: `?preview=therapist|none` forces the therapist state (never reaches the database). */
const isDev = process.env.NODE_ENV !== "production";

const STEP_ART: readonly MethodArtName[] = ["read", "ask", "tap", "say"];
/** One-line principles (about 40 characters); the content's long form sits in a collapsed card below them. */
const PRINCIPLES = ["principle1", "principle2", "principle3"] as const;
const PILLAR_AREA: readonly AreaKey[] = ["stories", "feelings", "logic", "thinking", "sounds"];
const QTYPE_ICON: Record<(typeof QTYPES)[number], V2IconName> = {
  completion: "edit",
  recall: "clock",
  open: "chat",
  wh: "qbubble",
  distancing: "path",
};

/** Year of a reference ("Whitehurst … (1988). …"): the first (YYYY) in the citation. */
const refYear = (ref: string) => /\((\d{4})\)/.exec(ref)?.[1] ?? "";

/**
 * "Ako to funguje" (Design v2 SPEC §4, mockup f=method): the story of how a conversation goes. Hero, four
 * pictogram steps, three equal answer levels, the five question types, the research as cards with author chips,
 * principles and privacy. The old Metodika (#metodika, plan exercises from a speech therapist) is a collapsed card
 * that only exists when the child is connected to a therapist; the privacy text (#sukromie) is collapsed too.
 * The back link returns to Cvičenia when the page was opened from there (`?from=home`), else to Profil.
 */
export default async function MethodPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const locale = await getLocale();
  const [t, tv, tp, td, about, { child }] = await Promise.all([
    getTranslations("ev"),
    getTranslations("evV2"),
    getTranslations("evParent"),
    getTranslations("evV2.domains"),
    loadConversationAbout(locale),
    getActiveChild(),
  ]);
  const sp = await searchParams;
  const preview = isDev && typeof sp.preview === "string" ? sp.preview : undefined;
  // opened from the Cvičenia teaser (`?from=home`): back goes there; otherwise back to Profil
  const fromHome = sp.from === "home";
  const hasTherapist = preview === "therapist" ? true : preview === "none" ? false : Boolean(child?.therapist_id);

  const total = about.references.length;
  const sourcesLabel = tv("nav.methodSources", { n: total });
  // the methodology canon is written in Slovak (citations kept verbatim across locales)
  const skLang = locale === "sk" ? undefined : "sk";
  const methodDomains = DOMAINS.filter((d) => DOMAIN_METHOD[d]);
  const qtypes: QTypeItem[] = QTYPES.map((k) => ({ key: k, icon: QTYPE_ICON[k], name: t(`qtype.${k}.name`), desc: t(`qtype.${k}.desc`) }));

  return (
    <article className="v2-m">
      <Link href={fromHome ? "/app" : "/app/profile"} className="v2-link v2-m-back">
        <V2Icon name="arrowL" size="s" />
        {fromHome ? tp("back.exercises") : tp("back.profile")}
      </Link>

      <header className="v2-m-hero">
        <Sphere className="v2-m-orb" arcs={2} rotY={2.2} N={360} rngSeed={5} />
        <SectionLabel>{tv("method.kicker")}</SectionLabel>
        <DisplayTitle size="xxl" as="h1">
          {tv("method.title")}
        </DisplayTitle>
        <div className="v2-m-lede">
          <p className="v2-body">{tv("method.lede")}</p>
          <dl className="v2-m-stats">
            <div>
              <dt className="v2-cap">{tv("method.statSources", { n: total })}</dt>
              <dd>
                <Numeral>{total}</Numeral>
              </dd>
            </div>
            <div>
              <dt className="v2-cap">{tv("method.statMethods", { n: about.pillars.length })}</dt>
              <dd>
                <Numeral>{about.pillars.length}</Numeral>
              </dd>
            </div>
            <div>
              <dt className="v2-cap">{tv("method.statEu")}</dt>
              <dd>
                <Numeral>{tv("method.statEuValue")}</Numeral>
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <section className="v2-sec" aria-labelledby="m-steps">
        <SectionHead label={tv("method.stepsLabel")} title={<span id="m-steps">{tv("method.stepsTitle")}</span>} />
        <ol className="v2-m-flow">
          {about.howItWorks.slice(0, 4).map((s, i) => (
            <li key={i} className="v2-m-step">
              <MethodPictogram name={STEP_ART[i]} />
              <div>
                <span className="v2-m-step__n">{String(i + 1).padStart(2, "0")}</span>
                <h3>{s.title}</h3>
                <p className="v2-small">{tv(`method.step${i + 1}`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="v2-sec" aria-labelledby="m-tiers">
        <SectionHead label={t("about.tiersLabel")} title={<span id="m-tiers">{tv("method.tiersTitle")}</span>} />
        <ul className="v2-m-tiers">
          {TIERS.map((k) => (
            <li key={k} className={`v2-m-tier v2-m-tier--${k}`}>
              <V2TierGlyph tier={k} size={22} />
              <div>
                <b>{t(`tier.${k}.short`)}</b>
                <span className="v2-small">{t(`tier.${k}.hint`)}</span>
              </div>
            </li>
          ))}
        </ul>
        <p className="v2-cap v2-note">
          <V2Icon name="info" size="xs" />
          {tv("tiers.caption")}
        </p>
      </section>

      <section className="v2-sec" aria-labelledby="m-qtypes">
        <SectionHead label={tv("method.qtypesLabel")} title={<span id="m-qtypes">{t("about.qtypes")}</span>} />
        <MethodQTypes items={qtypes} label={t("about.qtypes")} />
      </section>

      <section className="v2-sec" id="vyskum" aria-labelledby="m-research">
        <SectionHead
          label={tv("method.researchLabel")}
          title={<span id="m-research">{tv("method.researchTitle")}</span>}
          aside={<ReferencesBadge references={about.references} label={sourcesLabel} />}
        />
        <div className="v2-m-pillars">
          {about.pillars.map((p, i) => {
            const n = i + 1;
            return (
              <Card key={p.title} as="article" className="v2-m-pillar" area={PILLAR_AREA[i]}>
                <AreaMark area={PILLAR_AREA[i]} />
                <div className="v2-m-pillar__body">
                  <h3>{tv(`method.pillarName${n}`)}</h3>
                  <p className="v2-small">{tv(`method.pillar${n}`)}</p>
                  {p.refs.length > 0 && (
                    <AuthorChips
                      items={p.refs.map((r) => ({ author: tv(`method.src.${r}`), year: refYear(about.references[r - 1] ?? "") }))}
                    />
                  )}
                </div>
              </Card>
            );
          })}
        </div>
        {/* one "why" for all five methods instead of a disclosure per card */}
        <MethodCollapse summary={tv("method.whyAll")}>
          {about.pillars.map((p) => (
            <p key={p.title} className="v2-body">
              <b>{p.title}.</b> {p.body}
            </p>
          ))}
        </MethodCollapse>
      </section>

      <section className="v2-sec" aria-labelledby="m-principles">
        <SectionHead title={<span id="m-principles">{t("about.principles")}</span>} />
        <Card className="v2-m-principles">
          <ul>
            {PRINCIPLES.map((k) => (
              <li key={k}>
                <V2Icon name="check" size="s" />
                <span className="v2-body">{tv(`method.${k}`)}</span>
              </li>
            ))}
          </ul>
        </Card>
        {/* the long form of the one-liners above */}
        <MethodCollapse summary={tv("method.principlesMore")}>
          {about.principles.map((p, i) => (
            <p key={i} className="v2-body">
              {p}
            </p>
          ))}
        </MethodCollapse>
      </section>

      {hasTherapist && (
        <section className="v2-sec v2-m-anchor" id="metodika" aria-labelledby="m-metodika">
          <SectionHead title={<span id="m-metodika">{tp("about.metodika")}</span>} />
          <MethodCollapse anchor="metodika" summary={tv("method.metodikaOpen")}>
            <p className="v2-small">{tp("about.metodikaLead")}</p>
            <ul className="v2-m-domains">
              {methodDomains.map((d) => (
                <li key={d}>
                  <AreaMark area={d} size="s" />
                  <div>
                    <b>{td(d)}</b>
                    <span className="v2-small" lang={skLang}>
                      {DOMAIN_METHOD[d].work}
                    </span>
                    <span className="v2-cap" lang={skLang}>
                      {DOMAIN_METHOD[d].authors}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            <MethodologySources label={tp("about.metodikaSources")} sources={METHODOLOGY_SOURCES} lang={skLang} />
          </MethodCollapse>
        </section>
      )}

      <section className="v2-sec v2-m-anchor" id="sukromie" aria-labelledby="m-privacy">
        <SectionHead title={<span id="m-privacy">{tp("about.privacy")}</span>} />
        <PrivacyTiles />
        <MethodCollapse anchor="sukromie" summary={tv("method.privacyMore")}>
          <p className="v2-body">{hasTherapist ? about.privacy : tv("method.privacySolo")}</p>
        </MethodCollapse>
      </section>

      <p className="v2-cap v2-note v2-m-disclaimer">
        <V2Icon name="info" size="xs" />
        {about.disclaimer}
      </p>
    </article>
  );
}
