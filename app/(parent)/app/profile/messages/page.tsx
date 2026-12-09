import { redirect } from "next/navigation";

/** The parent app is B2C: there is no therapist thread under Profil. */
export default function ProfileMessagesRedirect(): never {
  redirect("/app/profile");
}
