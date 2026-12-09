import { getTranslations } from "next-intl/server";
import IosRoot from "@/components/ios/IosRoot";
import { iosViewport } from "@/components/ios/viewport";
import { ParentNav, type NavChild } from "@/components/parent/ParentNav";
import { childAge } from "@/lib/conversation/age";
import { getActiveChild } from "@/lib/data/parent";
import { requireRole } from "@/lib/data/user";
import { kidOptions } from "@/lib/parent/data";

export const viewport = iosViewport;


/**
 * Parent area: the app root (system font and greys, styles/ios.css) + the 3-tab shell Cvičenia · Pokrok · Profil.
 * Without a linked child there is no navigation and every page shows the onboarding.
 */
export default async function ParentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireRole("parent");
  const { child, children: kids } = await getActiveChild();

  if (!child) {
    return (
      <IosRoot>
        <ParentNav bare>{children}</ParentNav>
      </IosRoot>
    );
  }

  const [options, tc] = await Promise.all([kidOptions(kids), getTranslations("evParent.child")]);
  const age = childAge(child.birth_year);
  const navChild: NavChild = {
    id: child.id,
    name: child.first_name,
    avatar: child.avatar,
    meta: age === null ? undefined : tc("age", { n: age }),
  };
  return (
    <IosRoot>
      <ParentNav child={navChild} kids={options}>
        {children}
      </ParentNav>
    </IosRoot>
  );
}
