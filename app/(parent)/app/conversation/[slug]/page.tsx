import "@/styles/ds/screens/v2-detail.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { DetailActions } from "@/components/parent/DetailActions";
import { DetailBefore, DetailMaterials, type BeforeStep } from "@/components/parent/DetailSections";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { AreaTag, Cover, DisplayTitle, FactTiles, PrintFrame, V2Icon, areaClass } from "@/components/v2";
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
 * Conversation detail (Design v2 SPEC §3 and §4 "Detail", no tab bar): back link, the exercise's own prints (or its
 * generated cover) on the area tint, the area tag (one label: the format is not repeated next to it), Fraunces title, one-sentence lede, three fact tiles, the one
 * `.btn` (a sticky dock on mobile, directly under the facts on desktop), "Pred začiatkom" as three
 * pictogram tiles. No research block (that is Profil > Ako to funguje). No billing UI (lib/billing.ts).
 * Opened from Pokrok (`?from=progress`), the back link returns there; otherwise to Cvičenia.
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
  const pictures = (ex.pictures ?? []).map((p) => ({ src: p.src, alt: "" }));
  const steps: BeforeStep[] = [
    { icon: "people", key: "sit" },
    reflection ? { icon: "clock", key: "after" } : ex.stimulusKind === "pictures" ? { icon: "phone", key: "pictures" } : { icon: "phone", key: "hold" },
    { icon: "speaker", key: "read" },
  ];
  const last = progress.get(ex.slug)?.lastAt;
  const doneOn = last ? format.dateTime(new Date(last), { day: "numeric", month: "long", timeZone: "Europe/Bratislava" }) : null;
  const ages = ex.ageMin === ex.ageMax ? `${ex.ageMin}` : `${ex.ageMin}–${ex.ageMax}`;

  return (
    <div className={`v2d ${areaClass(ex.area)}`}>
      <Link href={fromProgress ? "/app/progress" : "/app"} className="v2d-back">
        <V2Icon name="arrowL" size="s" />
        {fromProgress ? t("tabs.progress") : tp("back.exercises")}
      </Link>

      <div className="v2d-left">
        {pictures.length > 0 ? (
          <PrintFrame
            pictures={pictures.slice(0, 3)}
            area={ex.area}
            pill={
              <>
                <V2Icon name="image" size="xs" />
                {tv("cover.pictures", { n: pictures.length })}
              </>
            }
          />
        ) : (
          <div className="v2d-gen">
            <Cover n={ex.n} area={ex.area} mode="gen" />
          </div>
        )}
        {pictures.length > 1 && (
          <ul className="v2d-thumbs" aria-hidden="true">
            {pictures.map((p) => (
              <li key={p.src}>
                {/* eslint-disable-next-line @next/next/no-img-element -- static SVG illustrations from /public */}
                <img src={p.src} alt="" />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="v2d-info">
        <div className="v2-row v2d-meta">
          <AreaTag area={ex.area} />
          {doneOn && (
            <span className="v2d-done">
              <V2Icon name="check" size="xs" />
              {t("exercise.doneOn", { date: doneOn })}
            </span>
          )}
        </div>
        <DisplayTitle as="h1" size={ex.title.length > 30 ? "l" : "xl"} lang={contentLang}>
          {ex.title}
        </DisplayTitle>
        <p className="v2-body v2d-lede">{tv(`detail.lede.${reflection ? "reflection" : ex.stimulusKind}`)}</p>
        {contentLang && <p className="v2-cap v2d-last">{tp("detail.deNote")}</p>}

        <FactTiles
          area={ex.area}
          facts={[
            { icon: "child", value: ages, unit: tv("detail.ageUnit") },
            { icon: "clock", value: minutesOf(ex), unit: tv("detail.minutesUnit") },
            { icon: "qbubble", value: ex.questions.length, unit: tv("detail.questionsUnit", { n: ex.questions.length }) },
          ]}
        />

        <DetailActions slug={ex.slug} childId={child.id} titles={titles} title={ex.title} done={doneOn !== null} />

        <DetailBefore steps={steps} />
        {materials && !NOTHING.test(materials) && <DetailMaterials text={materials} lang={contentLang} />}
      </div>
    </div>
  );
}
