import { conversationNumber } from "@/lib/v2/areas";
import type { Metadata } from "next";
import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { LargeTitle } from "@/components/ios/LargeTitle";
import { Ic } from "@/components/ios/ui";
import { ChildAvatarButton } from "@/components/parent/ChildSwitch";
import ConversationSessionDetail from "@/components/parent/ConversationSessionDetail";
import { fixtureSessions, previewOf } from "@/components/parent/ProgressPreview";
import { ProgressSheetRow } from "@/components/parent/ProgressSheetRow";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { loadConversation } from "@/lib/conversation/content";
import { parseConversationDetail, savedQuote } from "@/lib/conversation/session";
import type { ContentLang } from "@/lib/conversation/types";
import { getActiveChild, getRecentSessions, localDayKey, localWeekdayIndex, type SessionRow } from "@/lib/data/parent";
import { conversationCatalog } from "@/lib/parent/data";
import { HISTORY_PAGE, appDayKey, historyPages, sessionMinutes } from "@/lib/parent/view";
import type { AreaKind } from "@/components/ios/ui";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ev");
  return { title: `${t("tabs.progress")} · Evolvea` };
}

const DAY_MS = 86_400_000;
const daysBetween = (laterKey: string, earlierKey: string) =>
  Math.round((Date.parse(`${laterKey}T12:00:00Z`) - Date.parse(`${earlierKey}T12:00:00Z`)) / DAY_MS);

/**
 * Pokrok: the finished conversations of the child, grouped by day (Dnes · Včera · Minulý týždeň · month names). One row
 * per conversation (area square, title, the time or the day), a tap opens the record: per question the answer the
 * parent tapped as closest. No streaks, no scores, no totals. Empty: "Zatiaľ nič". `?open=<slug>` opens the latest
 * record of that conversation (the done screen's and the detail's "Pozrieť odpovede").
 */
export default async function ProgressPage({
  searchParams,
}: {
  searchParams: Promise<{ history?: string | string[]; preview?: string | string[]; open?: string | string[] }>;
}) {
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;

  const sp = await searchParams;
  const preview = previewOf(sp.preview);
  const openSlug = typeof sp.open === "string" ? sp.open : undefined;
  const [t, tv, format, catalog, realSessions] = await Promise.all([
    getTranslations("ev"),
    getTranslations("evV2"),
    getFormatter(),
    conversationCatalog(),
    getRecentSessions(child.id, 3650),
  ]);
  const now = new Date();
  const fixture = preview === "filled" || preview === "therapist";
  const sessions: SessionRow[] =
    preview === "empty" ? [] : fixture ? fixtureSessions(child.id, (slug) => catalog.bySlug.get(slug)?.title ?? slug, now) : realSessions;

  /* only the conversations count (a session is a conversation when its detail says so) */
  const recs = sessions.flatMap((s) => {
    const conv = parseConversationDetail(s.detail);
    return conv ? [{ s, conv }] : [];
  });

  const title = (
    <LargeTitle title={t("tabs.progress")} trailing={<ChildAvatarButton />} />
  );

  if (recs.length === 0) {
    return (
      <div className="ap-page ap-page--tabs">
        {title}
        <div className="ap-empty">
          <Ic.chart size={48} />
          <h2 className="ap-title3">{tv("ios.nothingYet")}</h2>
          <p className="ap-body ap-sec">{tv("progress.empty.title")}</p>
          <Link href="/app" className="ap-btn">
            {tv("ios.pickConversation")}
          </Link>
        </div>
      </div>
    );
  }

  /* ---------------- paging + the answers' quotes */
  const pages = sp.history === undefined ? 1 : historyPages(sp.history);
  const openAt = openSlug ? recs.findIndex((r) => r.conv.slug === openSlug) : -1;
  const limit = Math.max(pages * HISTORY_PAGE, openAt + 1);
  const shown = recs.slice(0, limit);
  const openId = openAt >= 0 ? recs[openAt].s.id : undefined;
  const bundles = new Map(
    await Promise.all(
      [...new Set(shown.map((r) => `${r.conv.slug}|${r.conv.lang}`))].map(
        async (k) => [k, await loadConversation(k.split("|")[0], k.split("|")[1] as ContentLang)] as const,
      ),
    ),
  );

  /* ---------------- grouping by day */
  const todayKey = localDayKey(now);
  const cap = (s: string) => s.charAt(0).toLocaleUpperCase(catalog.locale) + s.slice(1);
  const tz = "Europe/Bratislava";
  const weekIdx = localWeekdayIndex(now);
  const groupOf = (iso: string): { key: string; label: string } => {
    const diff = daysBetween(todayKey, appDayKey(iso));
    if (diff <= 0) return { key: "0", label: tv("progress.day.today") };
    if (diff === 1) return { key: "1", label: tv("progress.day.yesterday") };
    if (diff <= weekIdx) return { key: "2", label: tv("progress.day.thisWeek") };
    if (diff <= weekIdx + 7) return { key: "3", label: tv("progress.day.lastWeek") };
    const d = new Date(iso);
    const sameYear = d.toLocaleDateString("en-CA", { timeZone: tz, year: "numeric" }) === now.toLocaleDateString("en-CA", { timeZone: tz, year: "numeric" });
    return {
      key: d.toLocaleDateString("en-CA", { timeZone: tz }).slice(0, 7),
      label: cap(format.dateTime(d, sameYear ? { month: "long", timeZone: tz } : { month: "long", year: "numeric", timeZone: tz })),
    };
  };
  const whenOf = (iso: string) => {
    const diff = daysBetween(todayKey, appDayKey(iso));
    const d = new Date(iso);
    if (diff <= 1) return format.dateTime(d, { hour: "2-digit", minute: "2-digit", timeZone: tz });
    if (diff <= weekIdx + 7) return `${cap(format.dateTime(d, { weekday: "short", timeZone: tz }).replace(/\.$/, ""))} ${format.dateTime(d, { hour: "2-digit", minute: "2-digit", timeZone: tz })}`;
    return format.dateTime(d, { day: "numeric", month: "numeric", timeZone: tz });
  };

  const groups: { key: string; label: string; items: typeof shown }[] = [];
  for (const r of shown) {
    const g = groupOf(r.s.started_at);
    const last = groups[groups.length - 1];
    if (last && last.key === g.key) last.items.push(r);
    else groups.push({ ...g, items: [r] });
  }
  const hasMore = recs.length > shown.length;

  return (
    <div className="ap-page ap-page--tabs">
      {title}
      <div style={{ paddingTop: 12 }}>
        {groups.map((g, gi) => (
          <section key={g.key} aria-labelledby={`ap-pg-${g.key}`}>
            {gi > 0 && <div className="ap-sp" />}
            <h2 id={`ap-pg-${g.key}`} className="ap-gh">
              {g.label}
            </h2>
            <div className="ap-group">
              {g.items.map(({ s, conv }) => {
                /* a record played in another language than the app's: the sheet says so (and marks the text's language) */
                const recLang = conv.lang !== catalog.locale ? conv.lang : undefined;
                const ex = bundles.get(`${conv.slug}|${conv.lang}`);
                const rowTitle = (recLang ? ex?.title : undefined) ?? catalog.bySlug.get(conv.slug)?.title ?? "—";
                const quotes = conv.answers.map((a) => savedQuote(ex?.questions[a.i], a));
                const iso = s.started_at;
                const day = groupOf(iso).key;
                const dayWord = day === "0" ? tv("progress.day.today") : day === "1" ? tv("progress.day.yesterday") : format.dateTime(new Date(iso), { day: "numeric", month: "numeric", timeZone: tz });
                const time = format.dateTime(new Date(iso), { hour: "2-digit", minute: "2-digit", timeZone: tz });
                return (
                  <ProgressSheetRow
                    key={s.id}
                    area={conv.area as AreaKind}
                    n={conversationNumber(conv.slug)}
                    title={rowTitle}
                    when={whenOf(iso)}
                    label={tv("progress.sheet.open", { title: rowTitle })}
                    lang={recLang}
                    langBadge={recLang?.toUpperCase()}
                    sessionId={s.id}
                    repeatHref={`/app/conversation/${conv.slug}?from=progress`}
                    header={tv("ios.when", { day: dayWord, time, min: sessionMinutes(s) }) + (recLang ? ` · ${t(`settings.language.${recLang}`)}` : "")}
                    preview={!!preview}
                    defaultOpen={s.id === openId}
                  >
                    <ConversationSessionDetail detail={conv} quotes={quotes} />
                  </ProgressSheetRow>
                );
              })}
            </div>
          </section>
        ))}
        {hasMore && (
          <Link href={`/app/progress?history=${pages + 1}`} scroll={false} className="ap-link" style={{ marginTop: 12 }}>
            {tv("progress.older")}
          </Link>
        )}
      </div>
    </div>
  );
}
