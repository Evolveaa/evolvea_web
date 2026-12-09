import { notFound } from "next/navigation";
import { Onboarding } from "@/components/onboarding/Onboarding";

/**
 * QA preview of the onboarding (never in production): `?view=welcome|child`. The component runs `dry`: its final
 * button (create the child) calls nothing and only shows a toast.
 */
export default async function OnboardingPreview({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view } = await searchParams;
  return <Onboarding initialView={view === "child" || view === "3" ? "child" : "welcome"} dry />;
}
