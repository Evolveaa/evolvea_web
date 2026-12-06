import "@/styles/ds/screens/home.css";
import { getTranslations } from "next-intl/server";
import DsRoot from "@/components/ds/DsRoot";
import { dsViewportV2 } from "@/components/ds";
import { ParentNav, type NavChild } from "@/components/parent/ParentNav";
import { childAge } from "@/lib/conversation/age";
import { getActiveChild } from "@/lib/data/parent";
import { getUnreadCountForChild } from "@/lib/data/unread";
import { requireRole } from "@/lib/data/user";
import { therapistVisible } from "@/lib/therapist";
import { kidOptions } from "@/lib/parent/data";

export const viewport = dsViewportV2;

/**
 * Parent area (Design v2 SPEC §3): DS root + the 3-tab shell Cvičenia · Pokrok · Profil. Without a linked child the
 * navigation is hidden and every page shows the onboarding. The parent area is B2C (lib/therapist.ts): the unread dot on
 * Profil exists only when the therapist features are on AND the ACTIVE child has a linked therapist.
 */
export default async function ParentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const profile = await requireRole("parent");
  const { child, children: kids } = await getActiveChild();
  const [unread, options, tc] = await Promise.all([
    therapistVisible(child) && child ? getUnreadCountForChild(child.id, profile.id) : Promise.resolve(0),
    kids.length > 1 ? kidOptions(kids) : Promise.resolve(undefined),
    getTranslations("evParent.child"),
  ]);
  const age = child ? childAge(child.birth_year) : null;
  const navChild: NavChild | null = child
    ? { id: child.id, name: child.first_name, avatar: child.avatar, meta: age === null ? undefined : tc("age", { n: age }) }
    : null;

  return (
    <DsRoot className="ev-v2">
      <ParentNav unread={unread} bare={kids.length === 0} child={navChild} kids={options}>
        {children}
      </ParentNav>
    </DsRoot>
  );
}
