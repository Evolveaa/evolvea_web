import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { NavBack } from "@/components/ios/NavBack";
import { ApCover } from "@/components/ios/Cover";
import { Ic } from "@/components/ios/ui";
import { DetailActions } from "@/components/parent/DetailActions";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { contentLangFor, loadConversation, loadConversationCatalog } from "@/lib/conversation/content";
import { nbspShort } from "@/components/conversation/text";
import { isReflection, materialsOf, minutesOf } from "@/lib/conversation/meta";
import { getConversationProgress, getConversationRows } from "@/lib/data/conversation";
import { getActiveChild } from "@/lib/data/parent";

type Params = { params: Promise<{ slug: string }> };
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const ex = await loadConversation(slug, contentLangFor(await getLocale()));
  return ex ? { title: `${ex.title} · Evolvea` } : {};
}

/**
 * Conversation detail (no tab bar): back to the screen it was opened from, the drawing on the area colour, the title as a large
 * title (once), the format, three facts (age · minutes · questions), the skills it builds, "Pred začiatkom" (three plain rows), the
 * materials when something is needed, the study behind it (closed), and ONE "Začať" at the bottom. A done conversation says "Naposledy 7. 12."
 * and offers "Zopakovať rozhovor". Opened from Pokrok (`?from=progress`) the back link returns there.
 */
export default async function ConversationDetailPage({ params, searchParams }: Params & { searchParams: SearchParams }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const fromProgress = sp.from === "progress";
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;

  const locale = await getLocale();
  const lang = contentLangFor(locale);
  const [ex, rows, progress, format] = await Promise.all([loadConversation(slug, lang), getConversationRows(), getConversationProgress(child.id), getFormatter()]);
  // only exercises with an active DB row can be played (the play route 404s otherwise)
  if (!ex || !rows.get(ex.slug)?.is_active) notFound();

  const [t, tp, tv, catalog] = await Promise.all([
    getTranslations("ev"),
    getTranslations("evParent"),
    getTranslations("evV2"),
    loadConversationCatalog(lang),
  ]);
  const reflection = isReflection(ex);
  const contentLang = ex.lang !== locale ? ex.lang : undefined;
  const titles = Object.fromEntries(catalog.map((c) => [c.slug, c.title]));
  const materials = materialsOf(ex);
  const steps: { key: "sit" | "pictures" | "hold" | "read" | "after"; icon: React.ReactNode }[] = [
    { key: "sit", icon: <Ic.people /> },
    reflection
      ? { key: "after", icon: <Ic.clock /> }
      : { key: ex.stimulusKind === "pictures" ? "pictures" : "hold", icon: <Ic.phone /> },
    { key: "read", icon: <Ic.speaker size={22} /> },
  ];
  const ledeKind = reflection ? "reflection" : ex.stimulusKind === "pictures" ? "pictures" : ex.stimulusKind === "parent" ? "parent" : "read";
  const last = progress.get(ex.slug)?.lastAt;
  const doneOn = last ? format.dateTime(new Date(last), { day: "numeric", month: "numeric", timeZone: "Europe/Bratislava" }) : null;
  const ages = ex.ageMin === ex.ageMax ? `${ex.ageMin}` : `${ex.ageMin}–${ex.ageMax}`;
  const stats: [string, string][] = [
    [ages, tv("detail.ageUnit")],
    [minutesOf(ex), tv("detail.minutesUnit")],
    [String(ex.questions.length), tv("detail.questionsUnit", { n: ex.questions.length })],
  ];

  return (
    <div className="ap-page ap-page--bar">
      <NavBack href={fromProgress ? "/app/progress" : "/app"} label={fromProgress ? t("tabs.progress") : tp("back.exercises")} title={ex.title} />

      <div style={{ paddingTop: 6 }}>
        <ApCover area={ex.area} n={ex.n} priority className="ap-cover--hero" />
        <h1 className="ap-large" style={{ marginTop: 18 }} lang={contentLang}>
          {nbspShort(ex.title)}
        </h1>
        <p className="ap-body ap-sec" style={{ marginTop: 2 }} lang={contentLang}>
          {ex.format}
        </p>
        <p className="ap-sub ap-sec ap-lede">
          {tv(`detail.lede.${ledeKind}`)}
        </p>
        {contentLang && <p className="ap-foot ap-sec">{tp("detail.deNote")}</p>}
      </div>

      <div className="ap-group ap-stats" style={{ marginTop: 22 }}>
        {stats.map(([v, l]) => (
          <div key={l} className="ap-stat">
            <div className="ap-title3">{v}</div>
            <div className="ap-foot ap-sec">{l}</div>
          </div>
        ))}
      </div>
      {doneOn && <p className="ap-gf">{tv("detail.lastDone", { date: doneOn })}</p>}

      <div className="ap-sp" />
      <h2 className="ap-gh">{tv("detail.skills")}</h2>
      <ul className="ap-group" lang={contentLang}>
        {ex.skills.slice(0, 4).map((s) => (
          <li key={s} className="ap-row ap-row--static" style={{ ["--inset" as string]: "42px" }}>
            <span className={`ap-dot ap-dot--${ex.area}`} aria-hidden="true" />
            <span className="ap-grow">{s.charAt(0).toLocaleUpperCase() + s.slice(1)}</span>
          </li>
        ))}
      </ul>

      <div className="ap-sp" />
      <h2 className="ap-gh">{tv("detail.before")}</h2>
      <ul className="ap-group">
        {steps.map((s) => (
          <li key={s.key} className="ap-row ap-row--static" style={{ ["--inset" as string]: "52px" }}>
            <span className="ap-row__ic">{s.icon}</span>
            <span className="ap-grow">{tv(`detail.steps.${s.key}`)}</span>
          </li>
        ))}
      </ul>

      {materials && (
        <>
          <div className="ap-sp" />
          <h2 className="ap-gh">{tv("detail.materials")}</h2>
          <div className="ap-group">
            <p className="ap-row ap-row--static" lang={contentLang}>
              {materials}
            </p>
          </div>
        </>
      )}

      <div className="ap-sp" />
      <details className="ap-group ap-more">
        <summary className="ap-row">
          <span className="ap-grow">{tv("method.why")}</span>
          <span className="ap-chev" aria-hidden="true">
            <Ic.chevR />
          </span>
        </summary>
        <p className="ap-more__b" lang={contentLang}>
          {ex.research}
        </p>
      </details>

      <DetailActions slug={ex.slug} childId={child.id} titles={titles} title={ex.title} done={doneOn !== null} total={ex.questions.length} />
    </div>
  );
}
