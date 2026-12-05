import { notFound, redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import ConversationPlayer from "@/components/conversation/ConversationPlayer";
import PlayerUnavailable from "@/components/conversation/PlayerUnavailable";
import { parseReviewQuery, reviewAllowed, wantsRestart } from "@/components/conversation/review";
import { conversationTitles, reflectionHrefFor } from "@/components/conversation/server";
import ExercisePlayer from "@/components/player/ExercisePlayer";
import { canPractiseHere } from "@/lib/billing-server";
import { contentLangFor, loadConversation } from "@/lib/conversation/content";
import { getConversationRows } from "@/lib/data/conversation";
import {
  buildWeekOverview,
  computeStreak,
  getActivePlan,
  getRecentSessions,
  getSubscription,
  localDayKey,
} from "@/lib/data/parent";
import { requireRole } from "@/lib/data/user";
import { createClient } from "@/lib/supabase/server";
import { asSupportLevel, tryParseExerciseContent, type ExerciseRow } from "@/lib/exercises/types";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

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
  const { planItemId } = await params;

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
  const speechConsent = !!childRow?.speech_consent_at;

  const exercise = item.exercises as ExerciseRow;
  const content = tryParseExerciseContent(exercise.content);
  const childId = item.plans.child_id;

  if (!content) return <PlayerUnavailable href="/app" />;

  // Parent–child conversation assigned by the therapist: the conversation player.
  // (only the built-in: a therapist's copy of it must not reach the conversation player)
  if (content.type === "conversation") {
    if (!exercise.is_builtin) return <PlayerUnavailable href="/app" />;
    const [locale, rows, sp] = await Promise.all([getLocale(), getConversationRows(), searchParams]);
    const lang = contentLangFor(locale);
    const [bundle, titles] = await Promise.all([loadConversation(content.slug, lang), conversationTitles(lang)]);
    if (!bundle) return <PlayerUnavailable href="/app" />;
    return (
      <ConversationPlayer
        exercise={bundle}
        mode="live"
        childId={childId}
        planItemId={item.id}
        closeHref="/app"
        hasTherapist={!!childRow?.therapist_id}
        restart={wantsRestart(sp)}
        review={reviewAllowed("live") ? parseReviewQuery(sp) : null}
        reflectionHref={reflectionHrefFor(content.slug, childRow?.birth_year, rows)}
        titles={titles}
      />
    );
  }

  // Session chaining: after saving, offer the next exercise from today's
  // adaptive queue instead of bouncing the parent back home between each one.
  const [plan, sessions] = await Promise.all([
    getActivePlan(childId),
    getRecentSessions(childId),
  ]);
  const week = buildWeekOverview(plan, sessions);
  const nextEntry = week.today.find((e) => e.item.id !== item.id) ?? null;
  const next = nextEntry
    ? {
        href: `/app/exercise/${nextEntry.item.id}`,
        title: nextEntry.item.exercises.title,
        domain: nextEntry.item.exercises.domain,
      }
    : null;
  // Streak as it will read AFTER this session is saved (today counts) — same
  // Europe/Bratislava day bucketing as computeStreak, or the +1 goes wrong
  // between local midnight and 02:00 on a UTC host.
  const todayKey = localDayKey(new Date());
  const practisedToday = sessions.some((s) => localDayKey(s.started_at) === todayKey);
  const streakAfterSave = computeStreak(sessions) + (practisedToday ? 0 : 1);

  return (
    <ExercisePlayer
      exercise={exercise}
      content={content}
      supportLevel={asSupportLevel(item.support_level)}
      childId={childId}
      planItemId={item.id}
      mode="live"
      closeHref="/app"
      speechConsent={speechConsent}
      next={next}
      streakAfterSave={streakAfterSave}
    />
  );
}
