import { notFound } from "next/navigation";
import IosRoot from "@/components/ios/IosRoot";
import { iosViewport } from "@/components/ios/viewport";

export const viewport = iosViewport;

/** QA preview of the onboarding: never reachable in production. */
export default function GalleryLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (process.env.NODE_ENV === "production") notFound();
  return <IosRoot>{children}</IosRoot>;
}
