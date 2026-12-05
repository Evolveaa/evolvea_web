import Link from "next/link";
import { getFormatter, getTranslations } from "next-intl/server";
import { Avatar, Button, EmptyState, SectionHeader, StatStrip, Tag } from "@/components/ds";
import { AdherenceMeter, CellTitle, DataTable, type TableRow } from "@/components/therapist/DataTable";
import PageHeader from "@/components/therapist/PageHeader";
import { accessState, trialDaysLeft } from "@/lib/billing";
import { billingOn } from "@/lib/billing-server";
import { childAge } from "@/lib/conversation/age";
import { getFamilies, type FamilyOverview } from "@/lib/data/therapist";
import { getSessionProfile } from "@/lib/data/user";
import { localDayKey } from "@/lib/data/parent";
import { splitFamilies, triageReasons } from "@/lib/therapist/triage";

const CALM_LIMIT = 8;

/** Whole calendar days between two day keys (YYYY-MM-DD, Europe/Bratislava). */
function dayDiff(fromKey: string, toKey: string): number {
  return Math.round((Date.parse(`${toKey}T00:00:00Z`) - Date.parse(`${fromKey}T00:00:00Z`)) / 86_400_000);
}

export default async function TherapistDashboard({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const billing = await billingOn();
  const { all } = await searchParams;
  const [t, te, tt, format, session] = await Promise.all([
    getTranslations("therapist"),
    getTranslations("ev"),
    getTranslations("evTherapist"),
    getFormatter(),
    getSessionProfile(),
  ]);
  if (!session) return null;

  const families = await getFamilies(session.profile.id);
  const activeWeek = families.filter((f) => f.sessionsWeek > 0).length;
  const unreadTotal = families.reduce((n, f) => n + f.unread, 0);
  const { attention, calm } = splitFamilies(families);
  const shownCalm = all === "1" ? calm : calm.slice(0, CALM_LIMIT);
  const todayKey = localDayKey(new Date());

  const child = (f: FamilyOverview) => {
    const age = childAge(f.child.birth_year);
    return {
      lead: <Avatar name={f.child.first_name} size={32} />,
      cell: <CellTitle title={f.child.first_name} meta={age !== null ? te("count.years", { n: age }) : undefined} />,
    };
  };

  const subscription = (f: FamilyOverview) => {
    const state = accessState(f.subscription);
    if (state === "trial" && f.subscription) return tt("sub.trialDays", { n: trialDaysLeft(f.subscription) });
    return t(`subState.${state}`);
  };

  const week = (f: FamilyOverview) =>
    f.weeklyTarget > 0 ? (
      <AdherenceMeter done={f.sessionsWeek} target={f.weeklyTarget} label={te("common.nOfTotal", { n: f.sessionsWeek, total: f.weeklyTarget })} />
    ) : (
      <span className="tp-soft ds-num">{tt("dash.weekCount", { count: f.sessionsWeek })}</span>
    );

  const reasonText = (r: ReturnType<typeof triageReasons>[number]) => {
    switch (r.kind) {
      case "silent":
        return r.days === null ? t("flags.quiet30") : t("flags.silentDays", { days: r.days });
      case "behind":
        return t("flags.behindPlan");
      case "slowed":
        return t("flags.slowed");
      case "unread":
        return t("flags.unread");
    }
  };

  const lastActivity = (f: FamilyOverview) => {
    if (!f.lastSessionAt) {
      const since = format.dateTime(new Date(f.child.created_at), { day: "numeric", month: "numeric" });
      return f.engagement === "fresh"
        ? tt("dash.notYet", { date: since })
        : t("noRecentActivity");
    }
    const days = Math.max(0, dayDiff(localDayKey(f.lastSessionAt), todayKey));
    const when = days === 0 ? tt("dash.today") : days === 1 ? tt("dash.yesterday") : tt("dash.daysAgo", { days });
    return f.lastExerciseTitle ? `${when} · ${f.lastExerciseTitle}` : when;
  };

  const attentionRows: TableRow[] = attention.map((f) => {
    const c = child(f);
    return {
      key: f.child.id,
      href: `/therapist/families/${f.child.id}`,
      linkLabel: f.child.first_name,
      lead: c.lead,
      cells: {
        child: c.cell,
        parent: f.parentName,
        reason: (
          <span className="tp-tags">
            {triageReasons(f).map((r, i) => (
              <Tag key={r.kind} tone={i === 0 ? "inverse" : "neutral"}>
                {reasonText(r)}
              </Tag>
            ))}
          </span>
        ),
        week: week(f),
        ...(billing ? { sub: subscription(f) } : {}),
      },
    };
  });

  const calmRows: TableRow[] = shownCalm.map((f) => {
    const c = child(f);
    return {
      key: f.child.id,
      href: `/therapist/families/${f.child.id}`,
      linkLabel: f.child.first_name,
      lead: c.lead,
      cells: {
        child: c.cell,
        parent: f.parentName,
        last: <span className="tp-soft">{lastActivity(f)}</span>,
        week: week(f),
        ...(billing ? { sub: subscription(f) } : {}),
      },
    };
  });

  const cols = (third: { key: string; label: string }) => [
    { key: "child", label: tt("dash.colChild"), width: "minmax(0, 1.1fr)" },
    { key: "parent", label: t("parentLabel"), width: "minmax(0, 1.1fr)", narrow: "meta" as const },
    { key: third.key, label: third.label, width: "minmax(0, 1.7fr)", narrow: third.key === "reason" ? ("reason" as const) : ("meta" as const) },
    { key: "week", label: tt("dash.colWeek"), width: "108px", narrow: "meta" as const },
    ...(billing ? [{ key: "sub", label: tt("dash.colSub"), width: "minmax(0, 1fr)", narrow: "meta" as const }] : []),
  ];

  return (
    <>
      <PageHeader
        title={t("dashTitle")}
        lede={tt("dash.lede")}
        actions={
          <Button href="/therapist/invites" size="compact" icon="plus" block={false}>
            {t("newInvite")}
          </Button>
        }
      />

      <StatStrip
        label={tt("dash.statsLabel")}
        items={[
          { value: families.length, label: t("statFamilies") },
          { value: activeWeek, label: t("statActiveWeek") },
          { value: attention.length, label: t("statAttention") },
          { value: unreadTotal, label: t("statUnread", { count: unreadTotal }) },
        ]}
      />

      {families.length === 0 ? (
        <EmptyState
          icon="users"
          title={t("noFamiliesTitle")}
          body={t("noFamiliesLead")}
          action={{ label: tt("dash.createInvite"), href: "/therapist/invites" }}
        />
      ) : (
        <>
          {attention.length > 0 && (
            <section aria-labelledby="tp-attention">
              <SectionHeader
                id="tp-attention"
                title={tt("dash.attention")}
                aside={<span className="t-foot t-soft">{tt("dash.familiesCount", { n: attention.length })}</span>}
              />
              <DataTable
                labelledBy="tp-attention"
                columns={cols({ key: "reason", label: tt("dash.colReason") })}
                rows={attentionRows}
              />
            </section>
          )}
          {calm.length > 0 && (
            <section aria-labelledby="tp-calm">
              <SectionHeader
                id="tp-calm"
                title={attention.length > 0 ? tt("dash.others") : tt("dash.allFamilies")}
                aside={<span className="t-foot t-soft">{tt("dash.familiesCount", { n: calm.length })}</span>}
              />
              <DataTable
                labelledBy="tp-calm"
                columns={cols({ key: "last", label: tt("dash.colLast") })}
                rows={calmRows}
                footer={
                  calm.length > CALM_LIMIT ? (
                    all === "1" ? (
                      <Link href="/therapist" className="tp-link" scroll={false}>
                        {tt("dash.showFewer")}
                      </Link>
                    ) : (
                      <Link href="/therapist?all=1" className="tp-link" scroll={false}>
                        {tt("dash.showAll", { n: calm.length })}
                      </Link>
                    )
                  ) : undefined
                }
              />
            </section>
          )}
        </>
      )}
    </>
  );
}
