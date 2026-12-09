import { redirect } from "next/navigation";

/** The parent app is B2C: there are no messages with a therapist (old links and notification deep links land on Cvičenia). */
export default function MessagesRedirect(): never {
  redirect("/app");
}
