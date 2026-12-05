import { cache } from "react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { MONTHLY_PRICE_EUR } from "@/lib/billing";
import { childAge } from "@/lib/conversation/age";
import { contentLangFor, loadConversationCatalog } from "@/lib/conversation/content";
import type { ConversationSummary } from "@/lib/conversation/types";
import { getConversationRows } from "@/lib/data/conversation";
import type { Child } from "@/lib/data/parent";
import type { KidOption } from "@/components/parent/ChildSheet";

/**
 * Server helpers shared by the parent screens (REDESIGN §1). Read-only queries;
 * RLS limits every one of them to the signed-in parent's own families.
 */

/** therapist id → full name, for the therapists linked to the given children. */
export const getTherapistNames = cache(async (ids: string): Promise<Map<string, string>> => {
  const list = ids.split(",").filter(Boolean);
  const names = new Map<string, string>();
  if (list.length === 0) return names;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name").in("id", list);
  for (const p of data ?? []) if (p.full_name?.trim()) names.set(p.id, p.full_name.trim());
  return names;
});

/** Therapist names of these children (cache key = sorted id list). */
export function therapistNamesFor(children: readonly Child[]) {
  const ids = [...new Set(children.map((c) => c.therapist_id).filter((v): v is string => !!v))].sort();
  return getTherapistNames(ids.join(","));
}

/** Options of the child sheet (DESIGN-WEB §2.10): "{age} · {therapist}". */
export async function kidOptions(children: readonly Child[]): Promise<KidOption[]> {
  const [t, ev, names] = await Promise.all([getTranslations("evParent.child"), getTranslations("ev"), therapistNamesFor(children)]);
  return children.map((c) => {
    const age = childAge(c.birth_year);
    const ageText = age === null ? t("ageUnknown") : t("age", { n: age });
    const therapist = c.therapist_id ? names.get(c.therapist_id) : undefined;
    return {
      id: c.id,
      name: c.first_name,
      avatar: c.avatar ?? undefined,
      meta: therapist ? `${ageText}${ev("common.separator")}${therapist}` : ageText,
    };
  });
}

/** "9,90 €" in the UI locale. */
export async function monthlyPrice(): Promise<string> {
  const format = await getFormatter();
  return format.number(MONTHLY_PRICE_EUR, { style: "currency", currency: "EUR" });
}

/**
 * The conversation summaries in the content language of the UI locale (de → sk).
 * `list` holds only the exercises that have an active DB row, because only those can be
 * played (until supabase/seed/conversation.sql is applied it is empty and the parent
 * screens simply leave conversations out). `bySlug` covers all 20, for titles.
 */
export async function conversationCatalog(): Promise<{
  list: ConversationSummary[];
  bySlug: Map<string, ConversationSummary>;
  locale: string;
}> {
  const locale = await getLocale();
  const [all, rows] = await Promise.all([loadConversationCatalog(contentLangFor(locale)), getConversationRows()]);
  const list = all.filter((c) => rows.get(c.slug)?.is_active);
  return { list, bySlug: new Map(all.map((c) => [c.slug, c])), locale };
}
