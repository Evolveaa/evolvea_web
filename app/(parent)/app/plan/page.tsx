import { redirect } from "next/navigation";

/** The parent app is B2C: there is no therapist plan screen (old links and bookmarks land on Cvičenia). */
export default function PlanRedirect(): never {
  redirect("/app");
}
