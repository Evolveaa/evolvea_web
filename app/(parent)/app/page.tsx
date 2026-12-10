import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import { LargeTitle } from "@/components/ios/LargeTitle";
import { AreaSquare, Chevron, DoneTag, Ic, type AreaKind } from "@/components/ios/ui";
import { ChildAvatarButton } from "@/components/parent/ChildSwitch";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { TodayCard, type TodayData } from "@/components/parent/TodayCard";
import { childAge, defaultAgeFilter, fitsAge, recommendedNext } from "@/lib/conversation/age";
import { draftHintCookie, parseDraftHint } from "@/lib/conversation/draftHint";
import { getConversationProgress } from "@/lib/data/conversation";
import { getActiveChild } from "@/lib/data/parent";
import { isReflection } from "@/lib/conversation/meta";
import { nbspShort } from "@/components/conversation/text";
import { conversationCatalog } from "@/lib/parent/data";
import { AREA_KEYS } from "@/lib/v2/areas";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ev");
  return { title: `${t("tabs.exercises")} · Evolvea` };
}

/**
 * Cvičenia: the large title with the child's initial, ONE "Na dnes" card, then a plain list per area: the title and a
 * trailing green "Hotovo" tag on finished rows (nothing on the others, so no row looks like a checkbox). No minutes, ages or counts on the rows (the catalogue
 * grows). The conversations are those that suit the child's age; if none does, all of them. Billing is paused.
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

  const contentLang = catalog.list[0]?.lang;
  const langAttr = contentLang && contentLang !== catalog.locale ? contentLang : undefined;
  const filter = defaultAgeFilter(childAge(child.birth_year));
  const fitting = catalog.list.filter((c) => fitsAge(c, filter));
  // the reflection is offered after another conversation (Hotovo), never as a cold start from the list
  const visible = (fitting.length > 0 ? fitting : catalog.list).filter((c) => !isReflection(c));

  const rec = recommendedNext(catalog.list, filter, progress);
  const toToday = (c: (typeof catalog.list)[number]): TodayData => ({ slug: c.slug, title: c.title, area: c.area, questions: c.questionCount, lang: langAttr });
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
          {AREA_KEYS.map((area) => {
            const items = visible.filter((c) => c.area === area);
            if (items.length === 0) return null;
            return (
              <section key={area} aria-labelledby={`ap-area-${area}`}>
                <div className="ap-sp" />
                <h2 id={`ap-area-${area}`} className="ap-gh-big">
                  {tv(`areas.${area}`)}
                </h2>
                <div className="ap-group">
                  {items.map((c) => {
                    const done = progress.has(c.slug);
                    return (
                      <Link
                        key={c.slug}
                        href={`/app/conversation/${c.slug}`}
                        className="ap-row"
                        style={{ ["--inset" as string]: "58px" }}
                        aria-label={done ? tv("ios.doneAria", { title: c.title }) : undefined}
                      >
                        <AreaSquare area={area as AreaKind} size={30} />
                        <span className="ap-grow" lang={langAttr}>
                          {nbspShort(c.title)}
                        </span>
                        {done && <DoneTag label={tv("ios.doneTag")} />}
                        <Chevron />
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
