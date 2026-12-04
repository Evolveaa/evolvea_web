import { redirect } from "next/navigation";

/** The old child profile moved into Profil (REDESIGN §1.1). */
export default function ChildRedirect(): never {
  redirect("/app/profile");
}
