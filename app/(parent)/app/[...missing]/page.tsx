import { notFound } from "next/navigation";

/** Unknown /app/... URLs render the in-app not-found (inside the tab shell). */
export default function Missing() {
  notFound();
}
