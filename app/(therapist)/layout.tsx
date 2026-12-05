import { getTranslations } from "next-intl/server";
import { AppNav, dsViewport } from "@/components/ds";
import DsRoot from "@/components/ds/DsRoot";
import TherapistAside from "@/components/therapist/TherapistAside";
import { billingOn } from "@/lib/billing-server";
import { getUnreadCount } from "@/lib/data/unread";
import { requireRole } from "@/lib/data/user";
import "@/styles/ds/screens/therapist.css";

export const viewport = dsViewport;

/**
 * Therapist portal frame (REDESIGN §5, DESIGN-WEB §5.3): DS root + the shared
 * navigation (phone tab bar · tablet top bar · desktop rail, content max 1120).
 * Tabs: Rodiny, Knižnica, Pozvánky, Provízie. The rail footer holds identity,
 * language/appearance and sign-out.
 */
export default async function TherapistLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const billing = await billingOn();
  const profile = await requireRole("therapist");
  const [t, te, tt, unread] = await Promise.all([
    getTranslations("shell"),
    getTranslations("ev"),
    getTranslations("evTherapist"),
    getUnreadCount(profile.id),
  ]);

  return (
    <DsRoot>
      <AppNav
        width="wide"
        homeHref="/therapist"
        brandSub={tt("nav.brandSub")}
        navLabel={t("navLabel")}
        tabs={[
          {
            href: "/therapist",
            label: t("tabs.families"),
            icon: "users",
            activeFor: ["/therapist/families"],
            badge: unread,
            badgeLabel: te("nav.unread", { n: unread }),
          },
          { href: "/therapist/library", label: t("tabs.library"), icon: "library" },
          { href: "/therapist/invites", label: t("tabs.invites"), icon: "mail" },
          ...(billing ? [{ href: "/therapist/referrals", label: t("tabs.referrals"), icon: "coin" as const }] : []),
        ]}
        aside={<TherapistAside name={profile.full_name} role={tt("nav.role")} />}
      >
        {children}
      </AppNav>
    </DsRoot>
  );
}
