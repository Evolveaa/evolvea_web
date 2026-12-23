/**
 * The research behind the homepage: every source with its real link.
 * Data lives in content/exercises/conversation/sources.json (same
 * order as about.<lang>.json `references`). Pure and isomorphic, so the unit
 * tests can check the data without Next.js.
 *
 * Honesty rules: the homepage lists only entries marked `verified: true` (an
 * unverified entry is a stand-in for a reference we could not find, so it is
 * not presented as a work the app is built on). A link is shown only for an
 * https URL (never a search link, never a guess). The claims on the page are
 * short paraphrases (messages evHome why.*) and carry no effect sizes.
 */

export type SourceKind = "article" | "chapter" | "report" | "book";
export type SourceLang = "sk" | "en" | "de";

/** One entry of sources.json. */
export interface RawSource {
  key: string;
  /** author label in Slovak ("Whitehurst a kol.") */
  authors: string;
  /** spelling of the name in another language, when it is not just "a kol." → "et al." (Vygotskij → Vygotsky) */
  authorsLocal?: Partial<Record<SourceLang, string>>;
  year: number;
  title: string;
  venue: string;
  url: string;
  kind: SourceKind;
  verified: boolean;
}

/** A source ready to render (authors localised, link only when verified). */
export interface HomeSource {
  key: string;
  authors: string;
  year: number;
  citation: string;
  /** null = show the citation without a link */
  url: string | null;
  kind: SourceKind;
}

/** The five ideas of "Why it works", each drawn as a small diagram (message keys evHome why.<topic>*). */
export type WhyTopic = "dialogic" | "story" | "scaffold" | "meta" | "sounds";

/** The main works behind each idea, oldest first (a handful per card; the full list is under "Všetky zdroje"). */
export const WHY: readonly { topic: WhyTopic; sources: readonly string[] }[] = [
  { topic: "dialogic", sources: ["whitehurst1988", "zevenbergen2003", "wwc2007", "lecce2014", "urban2023"] },
  { topic: "story", sources: ["stein1979", "paris2007", "gillam2023"] },
  { topic: "scaffold", sources: ["wood1976", "vygotsky1978", "leonard2021"] },
  { topic: "meta", sources: ["flavell1979", "markman1979", "ghatala1985", "duckworth2013", "roebers2017", "deboer2018", "brod2020", "eberhart2025", "eef2025"] },
  { topic: "sounds", sources: ["elkonin1973", "adams1998", "caravolas2019", "mikulajova2023"] },
];

/** Shorter labels for the small author · year links (Slovak; other languages via localAuthors). */
const SHORT: Record<string, string> = {
  eef2025: "EEF",
  mikulajova2023: "Mikulajová a kol.",
};

/** One author · year link under an idea (url null = shown as plain text). */
export interface WhyCite {
  key: string;
  label: string;
  year: number;
  url: string | null;
}

export interface WhyCard {
  topic: WhyTopic;
  cites: WhyCite[];
}

/** The idea cards with their works, from the verified list only (a missing work is left out, never invented). */
export function whyCards(all: readonly HomeSource[], lang: string): WhyCard[] {
  const by = new Map(all.map((s) => [s.key, s]));
  return WHY.map((w) => ({
    topic: w.topic,
    cites: w.sources.flatMap((key) => {
      const s = by.get(key);
      if (!s) return [];
      const label = SHORT[key] ? localAuthors(SHORT[key], lang) : s.authors;
      return [{ key, label, year: s.year, url: s.url }];
    }),
  }));
}

/** "Wood, Bruner a Ross" / "Whitehurst a kol." → "et al." and "&" outside Slovak. */
export function localAuthors(authors: string, lang: string): string {
  if (lang === "sk") return authors;
  return authors.replace(/ a kol\.$/, " et al.").replace(/ a /g, " & ");
}

/** "U.S.S.R." already ends a sentence: no second period. */
const sentence = (s: string) => (/[.?!]$/.test(s) ? s : `${s}.`);

/** `lang` is the UI locale of the page (sk / en / de), not the content language. */
export function toHomeSource(raw: RawSource, lang: string): HomeSource {
  const own = raw.authorsLocal?.[lang as SourceLang];
  const authors = own ?? localAuthors(raw.authors, lang);
  const linked = raw.verified === true && /^https:\/\//.test(raw.url);
  return {
    key: raw.key,
    authors,
    year: raw.year,
    citation: `${authors} (${raw.year}). ${sentence(raw.title)} ${sentence(raw.venue)}`,
    url: linked ? raw.url : null,
    kind: raw.kind,
  };
}

/** The full list on the homepage: verified entries only, in the data order, authors in the page language. */
export function homeSources(raw: readonly RawSource[], lang: string): HomeSource[] {
  return raw.filter((r) => r.verified === true).map((r) => toHomeSource(r, lang));
}
