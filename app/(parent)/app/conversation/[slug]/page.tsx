import "@/styles/ds/screens/detail.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { BottomDock, ChipList, Disclosure, FactStrip, Group, Note } from "@/components/ds";
import { BackLink } from "@/components/parent/BackLink";
import { DetailActions, DetailOtherDraft } from "@/components/parent/DetailActions";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { canPractise } from "@/lib/billing";
import { contentLangFor, loadConversation, loadConversationCatalog } from "@/lib/conversation/content";
import { formatKind, isReflection, materialsOf, minutesOf } from "@/lib/conversation/meta";
import { getConversationProgress, getConversationRows } from "@/lib/data/conversation";
import { getActiveChild, getSubscription } from "@/lib/data/parent";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const ex = await loadConversation(slug, contentLangFor(await getLocale()));
  return ex ? { title: `${ex.title} · Evolvea` } : {};
}

/**
 * Exercise detail (DS §8.3, REDESIGN §1.3, no tab bar): back "Cvičenia",
 * overline, title, summary, fact strip, skills, materials, before-start note,
 * research disclosure; dock "Začať" / "Pokračovať" (inline on desktop).
 */
export default async function ConversationDetailPage({ params }: Params) {
  const { slug } = await params;
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;

  const locale = await getLocale();
  const lang = contentLangFor(locale);
  const [ex, rows] = await Promise.all([loadConversation(slug, lang), getConversationRows()]);
  // only exercises with an active DB row can be played (the play route 404s otherwise)
  if (!ex || !rows.get(ex.slug)?.is_active) notFound();

  const [t, tp, format, progress, sub, catalog] = await Promise.all([
    getTranslations("ev"),
    getTranslations("evParent"),
    getFormatter(),
    getConversationProgress(child.id),
    getSubscription(child.id),
    loadConversationCatalog(lang),
  ]);
  const last = progress.get(ex.slug);
  const reflection = isReflection(ex);
  const kind = formatKind(ex);
  const materials = materialsOf(ex) ?? t("detail.materialsNone");
  const beforeStart = reflection
    ? t("detail.beforeStartReflection")
    : ex.stimulusKind === "pictures"
      ? t("detail.beforeStartPictures")
      : t("detail.beforeStartBody");
  const contentLang = ex.lang !== locale ? ex.lang : undefined;
  const titles = Object.fromEntries(catalog.map((c) => [c.slug, c.title]));

  return (
    <div className="l-screen detail">
      <div className="l-column detail__main">
        <BackLink href="/app" label={tp("back.exercises")} />
        <p className="t-over detail-kicker">
          {t("exercise.number", { n: ex.n })}
          {t("common.separator")}
          {t(`area.${ex.area}.name`)}
        </p>
        <h1 className="t-large detail-title" lang={contentLang}>
          {ex.title}
        </h1>
        <p className="t-body t-soft detail-lead">
          {t(`detail.summary.${reflection ? "reflection" : ex.stimulusKind}`, {
            questions: t("count.questions", { n: ex.questions.length }),
          })}
        </p>
        {last && (
          <p className="t-foot t-soft detail-last">
            {t("detail.lastDone", { date: format.dateTime(new Date(last.lastAt), { day: "numeric", month: "numeric" }) })}
          </p>
        )}

        <FactStrip
          items={[
            { label: t("detail.format"), value: kind ? t(`format.${kind}`) : <span lang={contentLang}>{ex.format}</span> },
            { label: t("detail.ages"), value: t("exercise.agesValue", { min: ex.ageMin, max: ex.ageMax }) },
            { label: t("detail.duration"), value: t("common.minutes", { n: minutesOf(ex) }) },
          ]}
        />

        {ex.skills.length > 0 && (
          <section className="detail-section" aria-labelledby="detail-skills">
            <h2 id="detail-skills" className="t-over detail-over">
              {t("detail.skills")}
            </h2>
            <div lang={contentLang}>
              <ChipList items={ex.skills} />
            </div>
          </section>
        )}

        <dl className="detail-materials">
          <dt className="t-body t-soft">{t("detail.materials")}</dt>
          <dd className="t-body" lang={materialsOf(ex) ? contentLang : undefined}>
            {materials}
          </dd>
        </dl>

        <section className="detail-section" aria-labelledby="detail-before">
          <h2 id="detail-before" className="t-over detail-over">
            {t("detail.beforeStart")}
          </h2>
          <Note>{beforeStart}</Note>
          {contentLang && <Note className="detail-lang">{tp("detail.deNote")}</Note>}
        </section>

        <section className="detail-section">
          <Group>
            <Disclosure title={t("detail.research")} level={2}>
              <div lang={contentLang}>
                {ex.frameworks.length > 0 && (
                  <p className="detail-frameworks">{t("detail.researchFrameworks", { list: ex.frameworks.join(", ") })}</p>
                )}
                <p>{ex.research}</p>
              </div>
            </Disclosure>
          </Group>
        </section>
        <DetailOtherDraft slug={ex.slug} childId={child.id} titles={titles} />
      </div>
      <BottomDock inlineOnDesktop>
        <DetailActions slug={ex.slug} childId={child.id} locked={!canPractise(sub)} />
      </BottomDock>
    </div>
  );
}
