import {
  CONVERSATION_SLUGS,
  contentLangFor,
  loadConversation,
  loadConversationAbout,
  loadConversationCatalog,
} from "@/lib/conversation/content";
import type { Area, ContentLang } from "@/lib/conversation/types";
import {
  ageSpan,
  areaCount,
  areaStats,
  eveningScreens,
  filterAges,
  liveAge,
  liveExchange,
  tryCard,
  type AreaStat,
  type EveningScreens,
  type LiveExchange,
  type TryTiers,
} from "./data";

/** Everything the parents' homepage shows that comes from the conversation content. */
export interface HomeData {
  lang: ContentLang;
  lo: number;
  hi: number;
  total: number;
  areaCount: number;
  ages: number[];
  catalog: { slug: string; title: string; area: Area; ageMin: number; ageMax: number }[];
  areas: AreaStat[];
  live: LiveExchange[];
  liveAge: number | null;
  tryCard: TryTiers;
  evening: EveningScreens;
  references: string[];
  privacy: string;
  disclaimer: string;
  /** illustration per area that has one in the repository (feelings / thinking are drawn inline) */
  art: Partial<Record<Area, string>>;
}

/** Which real exchanges the live card shows (SPEC §2): exercise, question, tier, which of the two examples. */
const LIVE_PICKS = [
  { slug: "cv-01", q: 1, tier: "strong", nth: 1 },
  { slug: "cv-18", q: 0, tier: "partial", nth: 0, skip: 1 },
  { slug: "cv-03", q: 1, tier: "needs", nth: 1 },
] as const;

export async function loadHomeData(locale: string): Promise<HomeData> {
  const lang = contentLangFor(locale);
  const [catalog, about, ex01, ex03, ex15, ex18] = await Promise.all([
    loadConversationCatalog(lang),
    loadConversationAbout(locale),
    loadConversation("cv-01", lang),
    loadConversation("cv-03", lang),
    loadConversation("cv-15", lang),
    loadConversation("cv-18", lang),
  ]);
  if (!ex01 || !ex03 || !ex15 || !ex18) throw new Error("home: conversation content is missing");
  const bySlug = { "cv-01": ex01, "cv-03": ex03, "cv-18": ex18 } as const;

  const live = LIVE_PICKS.map((p) => {
    const ex = bySlug[p.slug];
    return liveExchange(ex, { q: p.q, tier: p.tier, nth: p.nth, skip: "skip" in p ? p.skip : undefined });
  }).filter((x): x is LiveExchange => x !== null);

  const card = tryCard(ex15, 0, { strong: 0, partial: 0, needs: 1 });
  const evening = eveningScreens(ex01, 1, 0);
  if (!card || !evening || live.length === 0) throw new Error("home: conversation content has an unexpected shape");

  const { lo, hi } = ageSpan(catalog);
  return {
    lang,
    lo,
    hi,
    total: catalog.length || CONVERSATION_SLUGS.length,
    areaCount: areaCount(catalog),
    ages: filterAges(catalog),
    catalog: catalog.map((c) => ({ slug: c.slug, title: c.title, area: c.area, ageMin: c.ageMin, ageMax: c.ageMax })),
    areas: areaStats(catalog),
    live,
    liveAge: liveAge(live),
    tryCard: card,
    evening,
    references: about.references,
    privacy: about.privacy,
    disclaimer: about.disclaimer,
    art: {
      stories: "/illustrations/cv/ex06-1.svg",
      logic: `/illustrations/cv/ex19-1.${lang}.svg`,
      sounds: `/illustrations/cv/ex18-1.${lang}.svg`,
    },
  };
}
