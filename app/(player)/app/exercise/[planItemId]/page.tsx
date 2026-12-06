import { notFound, redirect } from "next/navigation";
import { VOICE_ENABLED } from "@/lib/voice";
import { getLocale } from "next-intl/server";
import ConversationPlayer from "@/components/conversation/ConversationPlayer";
import PlayerUnavailable from "@/components/conversation/PlayerUnavailable";
import { parseReviewQuery, reviewAllowed, wantsRestart } from "@/components/conversation/review";
import { conversationTitles, reflectionHrefFor } from "@/components/conversation/server";
import ExercisePlayer from "@/components/player/ExercisePlayer";
import { canPractiseHere } from "@/lib/billing-server";
import { contentLangFor, loadConversation } from "@/lib/conversation/content";
import { getConversationRows } from "@/lib/data/conversation";
import { getActivePlan, getRecentSessions, getSubscription, nextAfter, planProgress } from "@/lib/data/parent";
import { conversationRef } from "@/lib/parent/view";
import { requireRole } from "@/lib/data/user";
import { THERAPIST_ENABLED, therapistVisible } from "@/lib/therapist";
import { createClient } from "@/lib/supabase/server";
import { asSupportLevel, tryParseExerciseContent, type ExerciseRow } from "@/lib/exercises/types";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Where the player was opened from (`?from=`): closing goes back there, and the next item keeps it. */
const FROM_HREF = { plan: "/app/plan", progress: "/app/progress" } as const;
type From = keyof typeof FROM_HREF;
const parseFrom = (v: string | string[] | undefined): From | undefined => {
  const s = Array.isArray(v) ? v[0] : v;
  return s === "plan" || s === "progress" ? s : undefined;
};

/** The whole session history (the same window as Pokrok): a plan item done in July is still done. */
const FULL_HISTORY_DAYS = 3650;

/**
 * A plan item from the therapist (any exercise type). Dispatches on the content
 * type (REDESIGN §3.1): conversation exercises open the conversation player
 * (the session links to this plan item), every other type the legacy
 * ExercisePlayer with unchanged props.
 */
export default async function ExercisePage({
  params,
  searchParams,
}: {
  params: Promise<{ planItemId: string }>;
  searchParams: SearchParams;
}) {
  await requireRole("parent");
  // plan items come from the therapist: B2C-only parent app has no entry to them (old links, bookmarks)
  if (!THERAPIST_ENABLED) redirect("/app");
  const [{ planItemId }, sp] = await Promise.all([params, searchParams]);
  const from = parseFrom(sp.from);
  const closeHref = from ? FROM_HREF[from] : "/app";

  const supabase = await createClient();
  const { data: item } = await supabase
    .from("plan_items")
    .select("*, exercises(*), plans(child_id)")
    .eq("id", planItemId)
    .maybeSingle();

  if (!item || !item.exercises || !item.plans) notFound();

  // When billing is enabled, practice is gated on a living trial or active subscription.
  const sub = await getSubscription(item.plans.child_id);
  if (!(await canPractiseHere(sub))) redirect("/app/checkout");

  // Voice recording (describe-the-picture) is opt-in per child.
  const { data: childRow } = await supabase
    .from("children")
    .select("speech_consent_at, therapist_id, birth_year")
    .eq("id", item.plans.child_id)
    .maybeSingle();
  const speechConsent = VOICE_ENABLED && !!childRow?.speech_consent_at;

  const exercise = item.exercises as ExerciseRow;
  const content = tryParseExerciseContent(exercise.content);
  const childId = item.plans.child_id;

  if (!content) return <PlayerUnavailable href={closeHref} />;

  // Parent–child conversation assigned by the therapist: the conversation player.
  // (only the built-in: a therapist's copy of it must not reach the conversation player)
  if (content.type === "conversation") {
    if (!exercise.is_builtin) return <PlayerUnavailable href={closeHref} />;
    const [locale, rows] = await Promise.all([getLocale(), getConversationRows()]);
    const lang = contentLangFor(locale);
    const [bundle, titles] = await Promise.all([loadConversation(content.slug, lang), conversationTitles(lang)]);
    if (!bundle) return <PlayerUnavailable href={closeHref} />;
    return (
      <ConversationPlayer
        exercise={bundle}
        mode="live"
        childId={childId}
        planItemId={item.id}
        closeHref={closeHref}
        hasTherapist={therapistVisible(childRow)}
        restart={wantsRestart(sp)}
        review={reviewAllowed("live") ? parseReviewQuery(sp) : null}
        reflectionHref={reflectionHrefFor(content.slug, childRow?.birth_year, rows)}
        titles={titles}
      />
    );
  }

  // Session chaining: after saving, offer the next undone plan item (a plan item is done once) until today's dose is
  // reached; then the player shows its calm end screen instead.
  const [plan, sessions, titles] = await Promise.all([
    getActivePlan(childId),
    getRecentSessions(childId, FULL_HISTORY_DAYS),
    getLocale().then((locale) => conversationTitles(contentLangFor(locale))),
  ]);
  const nextEntry = nextAfter(planProgress(plan, sessions), item.id);
  const nextConv = nextEntry ? conversationRef(nextEntry.item.exercises) : null;
  const next = nextEntry
    ? {
        href: `/app/exercise/${nextEntry.item.id}${from ? `?from=${from}` : ""}`,
        title: (nextConv && titles[nextConv.slug]) || nextEntry.item.exercises.title,
        domain: nextEntry.item.exercises.domain,
      }
    : null;

  return (
    <ExercisePlayer
      exercise={exercise}
      content={content}
      supportLevel={asSupportLevel(item.support_level)}
      childId={childId}
      planItemId={item.id}
      mode="live"
      closeHref={closeHref}
      speechConsent={speechConsent}
      voiceAvailable={VOICE_ENABLED}
      next={next}
    />
  );
}
