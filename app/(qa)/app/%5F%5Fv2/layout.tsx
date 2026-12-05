import { notFound } from "next/navigation";
import DsRoot from "@/components/ds/DsRoot";
import { dsViewportV2 } from "@/components/ds";

export const viewport = dsViewportV2;

/** QA gallery of the Design v2 primitives: never reachable in production. */
export default function GalleryLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (process.env.NODE_ENV === "production") notFound();
  return <DsRoot className="ev-v2">{children}</DsRoot>;
}
