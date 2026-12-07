import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import ConversationPlayer from "@/components/conversation/ConversationPlayer";
import { parseReviewQuery, reviewAllowed, wantsRestart } from "@/components/conversation/review";
import { conversationTitles, reflectionHrefFor } from "@/components/conversation/server";
import { canPractiseHere } from "@/lib/billing-server";
import { contentLangFor, loadConversation } from "@/lib/conversation/content";
import { isConversationSlug } from "@/lib/conversation/types";
import { getConversationRows } from "@/lib/data/conversation";
import { getActiveChild, getSubscription } from "@/lib/data/parent";
import { requireRole } from "@/lib/data/user";
import { therapistVisible } from "@/lib/therapist";

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const exercise = isConversationSlug(slug) ? await loadConversation(slug, contentLangFor(await getLocale())) : null;
  return exercise ? { title: `${exercise.title} · Evolvea` } : {};
}

/**
 * Free conversation play (REDESIGN §1.3, §3.1): any of the 20 conversation
 * exercises, for the active child. Gated like every player route: parent →
 * child → living trial or subscription when billing is enabled (§2.8). The exercise must exist as an
 * active DB row (the session references it); until the 20 rows are seeded the
 * route is a 404.
 */
export default async function PlayConversationPage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  await requireRole("parent");
  const { slug } = await params;
  if (!isConversationSlug(slug)) notFound();

  const { child } = await getActiveChild();
  if (!child) redirect("/app"); // not linked yet: home shows the invite-code form

  const [sub, rows, locale, sp] = await Promise.all([
    getSubscription(child.id),
    getConversationRows(),
    getLocale(),
    searchParams,
  ]);
  // the player marks its done screen with ?done=1 (history.replaceState); a reload or "back" onto it must not restart a run
  if (sp.done) redirect(`/app/conversation/${slug}`);
  if (!(await canPractiseHere(sub))) redirect("/app/checkout");

  const row = rows.get(slug);
  if (!row || !row.is_active) notFound();

  const lang = contentLangFor(locale);
  const [exercise, titles] = await Promise.all([loadConversation(slug, lang), conversationTitles(lang)]);
  if (!exercise) notFound();

  return (
    <ConversationPlayer
      exercise={exercise}
      mode="live"
      childId={child.id}
      planItemId={null}
      closeHref="/app"
      backHref={`/app/conversation/${slug}`}
      hasTherapist={therapistVisible(child)}
      restart={wantsRestart(sp)}
      review={reviewAllowed("live") ? parseReviewQuery(sp) : null}
      reflectionHref={reflectionHrefFor(slug, child.birth_year, rows)}
      titles={titles}
    />
  );
}
