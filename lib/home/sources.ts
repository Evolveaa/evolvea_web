/**
 * The research behind the homepage: every source with its real link.
 * Data lives in content/exercises/conversation/sources.json (13 works, same
 * order as about.<lang>.json `references`). Pure and isomorphic, so the unit
 * tests can check the data without Next.js.
 *
 * Honesty rules: the homepage lists only entries marked `verified: true` (an
 * unverified entry is a stand-in for a reference we could not find, so it is
 * not presented as a work the app is built on). A link is shown only for an
 * https URL (never a search link, never a guess). The claims on the page are
 * short paraphrases (messages evHome res.c.*) and carry no effect sizes.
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

export interface FeaturedSource extends HomeSource {
  /** message id of the claim: evHome res.c.<claim> */
  claim: string;
}

/** The four cards, in order; `claim` is the key under evHome res.c. */
export const FEATURED: readonly { key: string; claim: string }[] = [
  { key: "whitehurst1988", claim: "whitehurst" },
  { key: "wwc2007", claim: "wwc" },
  { key: "wood1976", claim: "wood" },
  { key: "eef2025", claim: "eef" },
];

/** Used, in this order, when a featured source has no verified link. */
export const FALLBACK: readonly { key: string; claim: string }[] = [
  { key: "stein1979", claim: "stein" },
  { key: "flavell1979", claim: "flavell" },
];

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

/** The four cards: the featured works that have a link, topped up from the fallbacks. */
export function pickFeatured(all: readonly HomeSource[]): FeaturedSource[] {
  const by = new Map(all.map((s) => [s.key, s]));
  const out: FeaturedSource[] = [];
  const spare = [...FALLBACK];
  for (const f of FEATURED) {
    let pick = by.get(f.key);
    let claim = f.claim;
    while (!pick?.url) {
      const next = spare.shift();
      if (!next) {
        pick = undefined;
        break;
      }
      pick = by.get(next.key);
      claim = next.claim;
    }
    if (pick) out.push({ ...pick, claim });
  }
  return out;
}
