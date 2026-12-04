import { childAge } from "@/lib/conversation/age";
import { loadConversationCatalog } from "@/lib/conversation/content";
import type { ConversationRow } from "@/lib/data/conversation";
import { REFLECTION_SLUG } from "@/lib/conversation/meta";
import type { ContentLang } from "@/lib/conversation/types";

/**
 * Server helpers shared by the player routes (app/(player)/app/play,
 * app/(player)/app/exercise, app/(player)/therapist/preview).
 */

/** slug → title of every conversation exercise in `lang` (the conflict dialog names the other exercise). */
export async function conversationTitles(lang: ContentLang): Promise<Record<string, string>> {
  const catalog = await loadConversationCatalog(lang);
  return Object.fromEntries(catalog.map((c) => [c.slug, c.title]));
}

/**
 * "Pokračovať krátkym zamyslením (5 min)" on the wrap-up: the short reflection
 * (cv-05) follows another exercise for children from 8 years (or of unknown age),
 * and only when its DB row exists and is active (otherwise it could not be saved).
 */
export function reflectionHrefFor(
  slug: string,
  birthYear: number | null | undefined,
  rows: ReadonlyMap<string, ConversationRow>,
): string | null {
  if (slug === REFLECTION_SLUG) return null;
  const age = childAge(birthYear);
  if (age !== null && age < 8) return null;
  const row = rows.get(REFLECTION_SLUG);
  return row && row.is_active ? `/app/play/${REFLECTION_SLUG}` : null;
}
