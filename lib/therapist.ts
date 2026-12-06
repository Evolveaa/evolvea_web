/**
 * Speech-therapist features of the PARENT area. Off by default: the parent app is purely B2C (a parent does the
 * conversations with the child, nobody else is involved), for EVERY parent, including ones whose child is already
 * linked to a therapist. Off hides, never deletes: the link, the plan and the messages stay in the database.
 * Hidden when off: the therapist card and "Prepojiť kódom" in Profil, Správy, "Celý plán" (/app/plan), "Od logopéda"
 * on Cvičenia and Pokrok, the plan (legacy) exercises everywhere, the therapist-code step of onboarding and the
 * therapist wording of the privacy lines and of the sign-in panel. Turn on with EVOLVEA_THERAPIST=on (and redeploy).
 * The /therapist portal is not affected. Server-side: pass it down to client components as a prop.
 */
export const THERAPIST_ENABLED = therapistEnabledFrom(process.env.EVOLVEA_THERAPIST);

/** Strict parse of the flag: only the exact value "on" enables the therapist features. */
export function therapistEnabledFrom(value: string | undefined): boolean {
  return value === "on";
}

/** Is this child's therapist link visible to the parent? (flag on AND a therapist is linked) */
export function therapistVisible(child: { therapist_id?: string | null } | null | undefined): boolean {
  return THERAPIST_ENABLED && !!child?.therapist_id;
}
