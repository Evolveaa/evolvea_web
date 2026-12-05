import { redirect } from "next/navigation";

/**
 * The Správy tab is gone (owner decision 2026-12-05: the therapist is optional and her messages live inside Profil).
 * Old links, bookmarks and notification deep links land on the thread under Profil; without a linked therapist that
 * page sends the parent on to Profil.
 */
export default function MessagesRedirect(): never {
  redirect("/app/profile/messages");
}
