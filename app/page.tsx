import type { Metadata, Viewport } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import HomePage from "@/components/home/HomePage";
import { loadHomeData } from "@/lib/home/load";
import { waitlistCount } from "@/lib/waitlist/count";
import { loadConversationCatalog, contentLangFor } from "@/lib/conversation/content";
import { ageSpan } from "@/lib/home/data";

const OG_LOCALE = { sk: "sk_SK", en: "en_US", de: "de_DE" } as const;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations("evHome.meta");
  const { lo, hi } = ageSpan(await loadConversationCatalog(contentLangFor(locale)));
  const title = t("title");
  const description = t("description", { lo, hi });
  return {
    title,
    description,
    alternates: { canonical: "https://www.evolvea.sk/" },
    openGraph: {
      type: "website",
      siteName: "Evolvea",
      title,
      description,
      locale: OG_LOCALE[locale as keyof typeof OG_LOCALE] ?? OG_LOCALE.sk,
      url: "https://www.evolvea.sk/",
    },
    twitter: { card: "summary" },
  };
}

// The page is light (#FAFAF8) whatever the app theme, so the mobile browser
// chrome should match it — override the app's dark themeColor.
export const viewport: Viewport = {
  themeColor: "#FAFAF8",
};

/** "/" — the homepage for parents (waiting list). The speech-therapist page lives at /pre-logopedov. */
export default async function Home() {
  const locale = await getLocale();
  const [data, count] = await Promise.all([loadHomeData(locale), waitlistCount()]);
  return <HomePage data={data} count={count} />;
}
