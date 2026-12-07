import "@/styles/ds/screens/v2-detail.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { DetailActions } from "@/components/parent/DetailActions";
import { DetailBefore, DetailMaterials, type BeforeStep } from "@/components/parent/DetailSections";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { AreaTag, Cover, DisplayTitle, V2Icon, areaClass } from "@/components/v2";
import { contentLangFor, loadConversation, loadConversationCatalog } from "@/lib/conversation/content";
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

/** "Žiadne" / "Nič netreba …": nothing to prepare, so no materials card. */
const NOTHING = /^\s*(žiadne|nič netreba|nothing|none|no materials)/i;

/**
 * Conversation detail (Design v2 SPEC §3 and §4 "Detail", no tab bar): back link, the plain area cover (the same tile as
 * on the card), the area tag, Fraunces title, one-sentence lede, ONE meta line ("6–8 rokov · 10–15 min · 8 otázok"),
 * "Rozvíja: …" from the content, "Pred začiatkom" as a plain three-line list and the one `.btn` LAST (a sticky dock on
 * mobile). A done conversation says "Hotové 4. decembra" with the text link "Pozrieť odpovede" (its record in Pokrok).
 * No research block (that is Profil > Ako to funguje). No billing UI (lib/billing.ts). Opened from Pokrok
 * (`?from=progress`), the back link returns there; otherwise to Cvičenia.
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
  const steps: BeforeStep[] = [
    { icon: "people", key: "sit" },
    reflection ? { icon: "clock", key: "after" } : ex.stimulusKind === "pictures" ? { icon: "phone", key: "pictures" } : { icon: "phone", key: "hold" },
    { icon: "speaker", key: "read" },
  ];
  const last = progress.get(ex.slug)?.lastAt;
  const doneOn = last ? format.dateTime(new Date(last), { day: "numeric", month: "long", timeZone: "Europe/Bratislava" }) : null;
  const ages = ex.ageMin === ex.ageMax ? `${ex.ageMin}` : `${ex.ageMin}–${ex.ageMax}`;
  const meta = [
    `${ages} ${tv("detail.ageUnit")}`,
    t("common.minutes", { n: minutesOf(ex) }),
    tv("detail.questionsCount", { n: ex.questions.length }),
  ].join(t("common.separator"));
  const develops = ex.skills.slice(0, 3).join(t("common.separator"));

  return (
    <div className={`v2d ${areaClass(ex.area)}`}>
      <Link href={fromProgress ? "/app/progress" : "/app"} className="v2d-back">
        <V2Icon name="arrowL" size="s" />
        {fromProgress ? t("tabs.progress") : tp("back.exercises")}
      </Link>

      <div className="v2d-left">
        <div className="v2d-gen">
          <Cover n={ex.n} area={ex.area} />
        </div>
      </div>

      <div className="v2d-info">
        <div className="v2-row v2d-meta">
          <AreaTag area={ex.area} />
        </div>
        <DisplayTitle as="h1" size={ex.title.length > 30 ? "l" : "xl"} lang={contentLang}>
          {ex.title}
        </DisplayTitle>
        <p className="v2-body v2d-lede">{tv(`detail.lede.${reflection ? "reflection" : ex.stimulusKind}`)}</p>
        {contentLang && <p className="v2-cap v2d-last">{tp("detail.deNote")}</p>}

        <p className="v2d-facts">{meta}</p>
        {develops && (
          <p className="v2-small v2d-develops" lang={contentLang}>
            {tv("detail.develops", { what: develops })}
          </p>
        )}
        {doneOn && (
          <p className="v2d-done">
            <span className="v2d-done__text">
              <V2Icon name="check" size="xs" />
              {t("exercise.doneOn", { date: doneOn })}
            </span>
            <Link href={`/app/progress?open=${ex.slug}`} className="v2-link v2d-done__link">
              {tv("detail.viewAnswers")}
            </Link>
          </p>
        )}

        <DetailBefore steps={steps} />
        {materials && !NOTHING.test(materials) && <DetailMaterials text={materials} lang={contentLang} />}

        <DetailActions slug={ex.slug} childId={child.id} titles={titles} title={ex.title} done={doneOn !== null} />
      </div>
    </div>
  );
}
