import catalogRecords from "../../content/exercises/conversation/catalog.json";
import { aboutLocaleFor, contentLangFor } from "./lang";
import { toSummary } from "./meta";
import {
  CONTENT_LANGS,
  isConversationSlug,
  type ContentLang,
  type ConversationAbout,
  type ConversationExercise,
  type ConversationSummary,
} from "./types";

/**
 * Server-side loader of the conversation exercise text (REDESIGN §2.4, D3).
 *
 * The bundles are bundled JSON modules (template dynamic import over a fixed
 * directory), so they are traced for Vercel and never fetched at runtime.
 * Import only from server components / actions: a client import would pull
 * every bundle into the browser.
 *
 * Content is static, so results are memoised for the life of the server process.
 */

export { contentLangFor };

/** Slugs of the exercises, in exercise order (from the committed catalog). */
export const CONVERSATION_SLUGS: readonly string[] = (catalogRecords as { slug: string }[]).map((r) => r.slug);

const bundleCache = new Map<string, Promise<ConversationExercise | null>>();

async function importBundle(slug: string, lang: ContentLang): Promise<ConversationExercise | null> {
  try {
    const mod = (await import(`../../content/exercises/conversation/${lang}/${slug}.json`)) as {
      default: unknown;
    };
    const ex = mod.default as ConversationExercise;
    return ex && ex.slug === slug && ex.lang === lang ? ex : null;
  } catch {
    return null;
  }
}

/**
 * One exercise bundle in one language, or null when the slug is not a known
 * conversation exercise. `slug` is validated (`^cv-\d{2}$`) before any import.
 */
export function loadConversation(slug: string, lang: ContentLang): Promise<ConversationExercise | null> {
  if (!isConversationSlug(slug) || !CONVERSATION_SLUGS.includes(slug)) return Promise.resolve(null);
  if (!(CONTENT_LANGS as readonly string[]).includes(lang)) return Promise.resolve(null);
  const key = `${lang}/${slug}`;
  let p = bundleCache.get(key);
  if (!p) {
    // newer exercises exist in Slovak only: other languages show the Slovak text (its `lang` says so)
    p = importBundle(slug, lang).then((ex) => ex ?? (lang === "sk" ? null : loadConversation(slug, "sk")));
    bundleCache.set(key, p);
  }
  return p;
}

const catalogCache = new Map<ContentLang, Promise<ConversationSummary[]>>();

/** All exercises as light summaries (no question text), sorted by number. */
export function loadConversationCatalog(lang: ContentLang): Promise<ConversationSummary[]> {
  let p = catalogCache.get(lang);
  if (!p) {
    p = Promise.all(CONVERSATION_SLUGS.map((slug) => loadConversation(slug, lang))).then((all) =>
      all
        .filter((ex): ex is ConversationExercise => ex !== null)
        .map(toSummary)
        .sort((a, b) => a.n - b.n),
    );
    catalogCache.set(lang, p);
  }
  return p;
}

const aboutCache = new Map<string, Promise<ConversationAbout>>();

/** "O metóde" content for a UI locale (sk, en, de; anything else → sk). */
export function loadConversationAbout(locale: string): Promise<ConversationAbout> {
  const l = aboutLocaleFor(locale);
  let p = aboutCache.get(l);
  if (!p) {
    p = import(`../../content/exercises/conversation/about.${l}.json`).then(
      (m: { default: unknown }) => m.default as ConversationAbout,
    );
    aboutCache.set(l, p);
  }
  return p;
}
