import { redirect } from "next/navigation";

/** The old Metodika page is a section of O metóde now (REDESIGN §1.1, §1.7). */
export default function MetodikaRedirect(): never {
  redirect("/app/profile/about#metodika");
}
