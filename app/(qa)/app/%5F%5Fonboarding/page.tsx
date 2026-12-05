import { notFound } from "next/navigation";
import { Onboarding, type OnboardingView } from "@/components/onboarding/Onboarding";
import { V2Screen } from "@/components/v2";

/**
 * QA preview of the onboarding (never in production): `?view=1|2|3|code`. The component runs `dry`: its final
 * buttons (create the child, link by a code) call nothing and only show a toast.
 */
export default async function OnboardingPreview({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { view } = await searchParams;
  const initial: OnboardingView = view === "2" ? 2 : view === "3" ? 3 : view === "code" ? "code" : 1;
  return (
    <V2Screen>
      <Onboarding initialView={initial} dry />
    </V2Screen>
  );
}
