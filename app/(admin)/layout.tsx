import "@/styles/ds/screens/admin.css";
import type { Metadata } from "next";
import DsRoot from "@/components/ds/DsRoot";
import { dsViewportV2 } from "@/components/ds";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdmin, requireAdmin } from "@/lib/admin/data";

export const viewport = dsViewportV2;
export const dynamic = "force-dynamic";
/** The title is only set for a real admin: a non-admin sees the ordinary 404, whose tab must not reveal the console. */
export async function generateMetadata(): Promise<Metadata> {
  const robots = { index: false, follow: false, nocache: true };
  return (await getAdmin()) ? { title: "Evolvea · Konzola", robots } : { robots };
}

/**
 * Admin console (internal, read-only, Slovak only). Anyone who is not in public.admins gets the ordinary 404 — here and
 * again in every page / route handler (a layout does not protect the pages under it: they render in parallel).
 */
export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const admin = await requireAdmin();
  return (
    <DsRoot className="ev-v2">
      <AdminShell email={admin.email}>{children}</AdminShell>
    </DsRoot>
  );
}
