import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import ConversationPlayer from "@/components/conversation/ConversationPlayer";
import PlayerUnavailable from "@/components/conversation/PlayerUnavailable";
import { parseReviewQuery } from "@/components/conversation/review";
import { conversationTitles } from "@/components/conversation/server";
import ExercisePlayer from "@/components/player/ExercisePlayer";
import { contentLangFor, loadConversation } from "@/lib/conversation/content";
import { isConversationSlug } from "@/lib/conversation/types";
import { requireRole } from "@/lib/data/user";
import { createClient } from "@/lib/supabase/server";
import { tryParseExerciseContent, type ExerciseRow } from "@/lib/exercises/types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Therapists can play any visible exercise as a no-save preview. Dispatches on
 * the content type (REDESIGN §3.1): conversation exercises open the
 * conversation player in preview mode (never saves, draft in memory only),
 * every other type the legacy ExercisePlayer.
 *
 * `exerciseId` is the exercise row id; a conversation slug (`cv-06`) is
 * accepted too, because the conversation text lives in the repo and does not
 * need the DB row.
 */
export default async function ExercisePreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ exerciseId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRole("therapist");
  const { exerciseId } = await params;

  let slug: string | null = isConversationSlug(exerciseId) ? exerciseId : null;
  let legacy: { exercise: ExerciseRow; content: NonNullable<ReturnType<typeof tryParseExerciseContent>> } | null =
    null;

  if (!slug) {
    if (!UUID_RE.test(exerciseId)) notFound();
    const supabase = await createClient();
    const { data: exercise } = await supabase.from("exercises").select("*").eq("id", exerciseId).maybeSingle();
    if (!exercise) notFound();
    const content = tryParseExerciseContent(exercise.content);
    if (!content) return <PlayerUnavailable preview href="/therapist/library" />;
    if (content.type === "conversation") slug = content.slug;
    else legacy = { exercise: exercise as ExerciseRow, content };
  }

  if (legacy) {
    return (
      <ExercisePlayer
        exercise={legacy.exercise}
        content={legacy.content}
        supportLevel={3}
        mode="preview"
        closeHref="/therapist/library"
      />
    );
  }

  const [locale, sp] = await Promise.all([getLocale(), searchParams]);
  const lang = contentLangFor(locale);
  const [bundle, titles] = await Promise.all([loadConversation(slug!, lang), conversationTitles(lang)]);
  if (!bundle) notFound();

  return (
    <ConversationPlayer
      exercise={bundle}
      mode="preview"
      closeHref="/therapist/library"
      hasTherapist={false}
      review={parseReviewQuery(sp)}
      titles={titles}
    />
  );
}
