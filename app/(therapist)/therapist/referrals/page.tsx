import { redirect } from "next/navigation";
import { getFormatter, getTranslations } from "next-intl/server";
import { Avatar, EmptyState, StatStrip } from "@/components/ds";
import { CellTitle, DataTable, type TableRow } from "@/components/therapist/DataTable";
import PageHeader from "@/components/therapist/PageHeader";
import { accessState, COMMISSION_PER_FAMILY_EUR, COMMISSION_RATE, MONTHLY_PRICE_EUR, trialDaysLeft } from "@/lib/billing";
import { billingOn } from "@/lib/billing-server";
import { getFamilies } from "@/lib/data/therapist";
import { getSessionProfile } from "@/lib/data/user";

export default async function ReferralsPage() {
  const billing = await billingOn();
  if (!billing) redirect("/therapist");
  const [t, tTher, tt, format, session] = await Promise.all([
    getTranslations("therapist.referrals"),
    getTranslations("therapist"),
    getTranslations("evTherapist"),
    getFormatter(),
    getSessionProfile(),
  ]);
  const eur = (n: number) => format.number(n, { style: "currency", currency: "EUR" });
  if (!session) return null;

  const families = await getFamilies(session.profile.id);
  const byState = {
    active: families.filter((f) => accessState(f.subscription) === "active"),
    trial: families.filter((f) => accessState(f.subscription) === "trial"),
  };
  const monthly = byState.active.length * COMMISSION_PER_FAMILY_EUR;
  const potential = (byState.active.length + byState.trial.length) * COMMISSION_PER_FAMILY_EUR;

  const rows: TableRow[] = families.map((f) => {
    const state = accessState(f.subscription);
    return {
      key: f.child.id,
      lead: <Avatar name={f.child.first_name} size={32} />,
      cells: {
        family: <CellTitle title={f.child.first_name} meta={f.parentName} />,
        status:
          state === "trial" && f.subscription
            ? tt("sub.trialDays", { n: trialDaysLeft(f.subscription) })
            : tTher(`subState.${state}`),
        engagement: <span className="tp-soft">{tt("dash.weekCount", { count: f.sessionsWeek })}</span>,
        commission: <span className="ds-num">{state === "active" ? eur(COMMISSION_PER_FAMILY_EUR) : "—"}</span>,
      },
    };
  });

  return (
    <>
      <PageHeader
        title={t("pageTitle")}
        lede={t("pageLead", {
          price: eur(MONTHLY_PRICE_EUR),
          rate: Math.round(COMMISSION_RATE * 100),
          share: eur(COMMISSION_PER_FAMILY_EUR),
        })}
      />

      <StatStrip
        items={[
          { value: eur(monthly), label: t("statMonthly") },
          { value: byState.active.length, label: t("statActive") },
          { value: byState.trial.length, label: t("statTrial") },
          { value: eur(potential), label: t("statPotential") },
        ]}
      />

      {families.length === 0 ? (
        <EmptyState icon="handshake" title={t("emptyTitle")} body={t("emptyLead")} action={{ label: tt("dash.createInvite"), href: "/therapist/invites" }} />
      ) : (
        <div className="tp-section-gap">
          <DataTable
            label={t("pageTitle")}
            columns={[
              { key: "family", label: t("colFamily"), width: "minmax(0, 1.6fr)" },
              { key: "status", label: t("colStatus"), width: "minmax(0, 1.2fr)" },
              { key: "engagement", label: t("colEngagement"), width: "minmax(0, 1.2fr)" },
              { key: "commission", label: t("colCommission"), width: "110px", align: "end" },
            ]}
            rows={rows}
          />
        </div>
      )}

      <p className="tp-footnote t-foot t-soft">{t("disclaimer")}</p>
    </>
  );
}
