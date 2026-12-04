// legacy classes are still used by the shared MessageThread / SessionDetail until they are restyled (REDESIGN §4.2)
import "@/styles/app.css";
import "@/styles/ds/screens/home.css";
import DsRoot from "@/components/ds/DsRoot";
import { dsViewport } from "@/components/ds";
import { ParentNav } from "@/components/parent/ParentNav";
import { getChildren } from "@/lib/data/parent";
import { getUnreadCount } from "@/lib/data/unread";
import { requireRole } from "@/lib/data/user";

export const viewport = dsViewport;

/**
 * Parent area (docs/REDESIGN.md §1): DS root + 4-tab shell. Without a linked
 * child the navigation is hidden and every page shows the invite-code screen
 * (DESIGN-WEB §3.5).
 */
export default async function ParentLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const profile = await requireRole("parent");
  const [unread, kids] = await Promise.all([getUnreadCount(profile.id), getChildren()]);

  return (
    <DsRoot>
      <ParentNav unread={unread} bare={kids.length === 0}>
        {children}
      </ParentNav>
    </DsRoot>
  );
}
