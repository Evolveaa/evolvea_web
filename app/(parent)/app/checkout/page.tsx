import "@/styles/ds/screens/checkout.css";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ds";
import CheckoutForm from "@/components/app/CheckoutForm";
import { BackLink } from "@/components/parent/BackLink";
import { RedeemScreen } from "@/components/parent/RedeemScreen";
import { accessState, trialDaysLeft } from "@/lib/billing";
import { billingOn } from "@/lib/billing-server";
import { getActiveChild, getSubscription } from "@/lib/data/parent";
import { getConversationRows } from "@/lib/data/conversation";
import { monthlyPrice } from "@/lib/parent/data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evParent.checkout");
  return { title: `${t("title")} · Evolvea` };
}

const BENEFITS = ["benefit1", "benefit2", "benefit3", "benefit4"] as const;

/**
 * Predplatné (REDESIGN §1.8, DESIGN-WEB §3.7, mockup k): no tab bar; plan line
 * with the price, four benefits, the always-visible test-gateway note, the
 * decorative card fields and one docked primary. Same mock gateway action.
 */
export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  if (!(await billingOn())) redirect("/app");
  const { child } = await getActiveChild();
  if (!child) return <RedeemScreen />;

  const [sp, tp, sub, price, conversationRows] = await Promise.all([
    searchParams,
    getTranslations("evParent"),
    getSubscription(child.id),
    monthlyPrice(),
    getConversationRows(),
  ]);
  /* the "20 rozhovorov" benefit is promised only once the conversation rows exist */
  const conversationsAvailable = conversationRows.size > 0;
  const state = accessState(sub);
  const back = sp.from === "home" ? { href: "/app", label: tp("back.exercises") } : { href: "/app/profile", label: tp("back.profile") };

  return (
    <CheckoutForm childId={child.id} active={state === "active"} back={<BackLink {...back} />}>
      <BackLink {...back} />
      <h1 className="t-large pay-title">{tp("checkout.title")}</h1>
      <p className="t-body t-soft pa-lead">
        {state === "trial" && sub ? tp("checkout.leadTrial", { n: trialDaysLeft(sub) }) : tp("checkout.leadExpired")}
      </p>
      <div className="group pay-plan">
        <div className="pay-plan__head">
          <div>
            <p className="t-row pay-plan__name">{tp("checkout.planName")}</p>
            <p className="t-foot t-soft">{tp("checkout.planFor", { value: child.first_name })}</p>
          </div>
          <div className="pay-plan__price">
            <p className="t-stat ds-num">{price}</p>
            <p className="t-foot t-soft">{tp("checkout.perMonth")}</p>
          </div>
        </div>
        <ul className="pay-plan__benefits t-callout" aria-label={tp("checkout.benefits")}>
          {BENEFITS.map((k) => (
            <li key={k}>
              <Icon name="tick" size={18} />
              <span>{tp(k === "benefit2" && !conversationsAvailable ? "checkout.benefit2Alt" : `checkout.${k}`)}</span>
            </li>
          ))}
        </ul>
      </div>
    </CheckoutForm>
  );
}
