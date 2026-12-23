import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { LargeTitle } from "@/components/ios/LargeTitle";
import { ApCover } from "@/components/ios/Cover";
import { DoneTag, Ic } from "@/components/ios/ui";
import { ChildAvatarButton } from "@/components/parent/ChildSwitch";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { TodayCard, type TodayData } from "@/components/parent/TodayCard";
import { childAge, defaultAgeFilter, fitsAge, suggestToday, AREA_PRIORITY } from "@/lib/conversation/age";
import { contentLangFor } from "@/lib/conversation/lang";
import { draftHintCookie, parseDraftHint } from "@/lib/conversation/draftHint";
import { getConversationProgress } from "@/lib/data/conversation";
import { getActiveChild } from "@/lib/data/parent";
import { isReflection, weekSentence } from "@/lib/conversation/meta";
import { nbspShort, quote } from "@/components/conversation/text";
import { conversationCatalog } from "@/lib/parent/data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ev");
  return { title: `${t("tabs.exercises")} · Evolvea` };
}

/** "chápanie pohľadu druhého" → "Chápanie pohľadu druhého" (a few skills are written in lower case) */
const cap = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

/**
 * Cvičenia: the large title with the child's initial, ONE "Na dnes" card, then a shelf per area (what the area is for in
 * one line, cards that scroll sideways on a phone and wrap into a grid on a wide screen). A card is the drawing, the
 * title and the first skill it builds; a finished one carries a green "Hotovo" on the drawing, the others nothing, so
 * no card looks like a checkbox. No minutes, ages or counts (the catalogue grows). The conversations are those that suit the child's age; if none does, all of them. Billing is paused.
 */
export default async function HomePage({ searchParams }: { searchParams: Promise<{ preview?: string }> }) {
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;

  const preview = process.env.NODE_ENV !== "production" ? (await searchParams).preview : undefined;
  const [jar, t, tv, catalog, progress] = await Promise.all([
    cookies(),
    getTranslations("ev"),
    getTranslations("evV2"),
    conversationCatalog(),
    getConversationProgress(child.id),
  ]);

  /** `lang` attribute of a conversation whose text is in another language than the app (newer ones are Slovak only) */
  const langOf = (c: (typeof catalog.list)[number]) => (c.lang !== catalog.locale ? c.lang : undefined);
  const filter = defaultAgeFilter(childAge(child.birth_year));
  const fitting = catalog.list.filter((c) => fitsAge(c, filter));
  // the reflection is offered after another conversation (Hotovo), never as a cold start from the list
  const visible = (fitting.length > 0 ? fitting : catalog.list).filter((c) => !isReflection(c));

  // newer conversations exist in Slovak only: the ones in the parent's own language come first
  const ownLang = contentLangFor(catalog.locale);
  const own = catalog.list.filter((c) => c.lang === ownLang);
  const rec = suggestToday(own, filter, progress) ?? suggestToday(catalog.list, filter, progress);
  const toToday = (c: (typeof catalog.list)[number]): TodayData => ({
    slug: c.slug,
    n: c.n,
    title: c.title,
    area: c.area,
    skill: cap(c.skills[0] ?? c.format),
    questions: c.questionCount,
    lang: langOf(c),
  });
  const week = weekSentence(catalog.list, progress);
  const drafts: Record<string, TodayData> = Object.fromEntries(catalog.list.map((c) => [c.slug, toToday(c)]));
  const draftHint = preview === "resume" ? { slug: "cv-15", step: 3 } : parseDraftHint(jar.get(draftHintCookie(child.id))?.value);

  return (
    <div className="ap-page ap-page--tabs">
      <LargeTitle title={t("tabs.exercises")} trailing={<ChildAvatarButton />} />

      {catalog.list.length === 0 ? (
        <div className="ap-empty">
          <Ic.list size={48} />
          <h2 className="ap-title3">{tv("home.noCatalog")}</h2>
        </div>
      ) : (
        <>
          <div style={{ paddingTop: 8 }}>
            <TodayCard childId={child.id} suggestion={rec ? toToday(rec) : null} drafts={drafts} hint={draftHint} />
          </div>
          {week?.takeaway && (
            <section className="ap-week" aria-labelledby="ap-week-t">
              <h2 id="ap-week-t" className="ap-say__k">
                <Ic.quote size={14} />
                {tv("home.week")}
              </h2>
              <p className="ap-week__t" lang={langOf(week)}>
                {quote(week.lang, week.takeaway)}
              </p>
            </section>
          )}
          {AREA_PRIORITY.map((area) => {
            const items = visible.filter((c) => c.area === area).sort((a, b) => Number(b.lang === ownLang) - Number(a.lang === ownLang));
            if (items.length === 0) return null;
            return (
              <section key={area} aria-labelledby={`ap-area-${area}`} className="ap-shelf">
                <h2 id={`ap-area-${area}`} className="ap-title2">
                  {tv(`areas.${area}`)}
                </h2>
                <p className="ap-sub ap-sec ap-shelf__line">{tv(`home.areaLine.${area}`)}</p>
                <ul className="ap-shelf__row">
                  {items.map((c) => {
                    const done = progress.has(c.slug);
                    return (
                      <li key={c.slug}>
                        <Link href={`/app/conversation/${c.slug}`} className="ap-card" aria-label={done ? tv("ios.doneAria", { title: c.title }) : undefined}>
                          <span className="ap-card__pic">
                            <ApCover area={c.area} n={c.n} />
                            {done && <DoneTag label={tv("ios.doneTag")} />}
                          </span>
                          <span className="ap-card__t" lang={langOf(c)}>
                            {nbspShort(c.title)}
                          </span>
                          <span className="ap-card__s" lang={langOf(c)}>
                            {cap(c.skills[0] ?? c.format)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
