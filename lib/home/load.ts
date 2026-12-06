import {
  CONVERSATION_SLUGS,
  contentLangFor,
  loadConversation,
  loadConversationAbout,
  loadConversationCatalog,
} from "@/lib/conversation/content";
import type { Area, ContentLang } from "@/lib/conversation/types";
import sourcesJson from "@/content/exercises/conversation/sources.json";
import {
  ageSpan,
  areaCards,
  areaCount,
  eveningScreens,
  liveAge,
  liveExchange,
  momentScene,
  type AreaCard,
  type EveningScreens,
  type LiveExchange,
  type MomentScene,
} from "./data";
import { homeSources, whyCards, type HomeSource, type RawSource, type WhyCard } from "./sources";

/** Everything the parents' homepage shows that comes from the conversation content. */
export interface HomeData {
  lang: ContentLang;
  lo: number;
  hi: number;
  total: number;
  areaCount: number;
  /** the five area cards: name, age range and every conversation title (content language) */
  areas: AreaCard[];
  live: LiveExchange[];
  liveAge: number | null;
  moment: MomentScene;
  /** the four small app screens of "How an evening looks" (one real question of a story) */
  evening: EveningScreens;
  /** the ideas of "Why it works" with their works, and the full list (verified entries only, authors in the UI locale) */
  sources: { why: WhyCard[]; all: HomeSource[] };
  disclaimer: string;
  /** the illustration of each area card (logic / sounds / thinking carry words, so they follow the language) */
  art: Record<Area, string>;
}

/** Which real exchanges the live card shows (SPEC §2): exercise, question, tier, which of the two examples. */
const LIVE_PICKS = [
  { slug: "cv-01", q: 1, tier: "strong", nth: 1 },
  { slug: "cv-18", q: 0, tier: "partial", nth: 0, skip: 1 },
  { slug: "cv-03", q: 1, tier: "needs", nth: 1 },
] as const;

export async function loadHomeData(locale: string): Promise<HomeData> {
  const lang = contentLangFor(locale);
  const [catalog, about, ex01, ex03, ex07, ex15, ex18] = await Promise.all([
    loadConversationCatalog(lang),
    loadConversationAbout(locale),
    loadConversation("cv-01", lang),
    loadConversation("cv-03", lang),
    loadConversation("cv-07", lang),
    loadConversation("cv-15", lang),
    loadConversation("cv-18", lang),
  ]);
  if (!ex01 || !ex03 || !ex07 || !ex15 || !ex18) throw new Error("home: conversation content is missing");
  const bySlug = { "cv-01": ex01, "cv-03": ex03, "cv-18": ex18 } as const;

  const live = LIVE_PICKS.map((p) => {
    const ex = bySlug[p.slug];
    return liveExchange(ex, { q: p.q, tier: p.tier, nth: p.nth, skip: "skip" in p ? p.skip : undefined });
  }).filter((x): x is LiveExchange => x !== null);

  const moment = momentScene(ex15, 0);
  // "Pokazený bicykel": a story the hero does not show, its fourth question (a causal "what would happen")
  const evening = eveningScreens(ex07, 3, 0);
  if (!moment || !evening || live.length === 0) throw new Error("home: conversation content has an unexpected shape");

  // authors follow the page (UI locale), not the content language: the DE page shows Slovak content
  const all = homeSources(sourcesJson as RawSource[], locale);
  const { lo, hi } = ageSpan(catalog);
  return {
    lang,
    lo,
    hi,
    total: catalog.length || CONVERSATION_SLUGS.length,
    areaCount: areaCount(catalog),
    areas: areaCards(catalog),
    live,
    liveAge: liveAge(live),
    moment,
    evening,
    sources: { why: whyCards(all, locale), all },
    disclaimer: about.disclaimer,
    art: {
      stories: "/illustrations/cv/ex06-1.svg",
      logic: `/illustrations/cv/ex19-1.${lang}.svg`,
      feelings: "/home/pocity.svg",
      sounds: `/illustrations/cv/ex18-1.${lang}.svg`,
      thinking: `/home/premyslanie.${lang === "sk" ? "sk" : "en"}.svg`,
    },
  };
}
