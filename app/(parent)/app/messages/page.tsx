import { redirect } from "next/navigation";
import { THERAPIST_ENABLED } from "@/lib/therapist";

/**
 * The Správy tab is gone (the therapist is optional and her messages live inside Profil). With the therapist features
 * off (lib/therapist.ts, the B2C default) there are no messages at all: back to Cvičenia. Otherwise old links and
 * notification deep links land on the thread under Profil.
 */
export default function MessagesRedirect(): never {
  redirect(THERAPIST_ENABLED ? "/app/profile/messages" : "/app");
}
