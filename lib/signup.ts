/**
 * Parent self-sign-up switch. Until launch parents can only join the waiting
 * list on "/"; the register page then shows a "join the waiting list" panel for
 * the parent role and registerAction refuses a parent sign-up.
 * Set EVOLVEA_PARENT_SIGNUP=open (deploy env, read once at module load) to open
 * it; unset or any other value keeps it closed. Therapist sign-up is unaffected.
 *
 * This is an application-level (UX) gate, NOT a security boundary: accounts are
 * created through Supabase Auth with the public key, so anyone can call its
 * sign-up endpoint directly. Real enforcement would need an auth hook or a check
 * in handle_new_user (database change, owner decision).
 */
export const PARENT_SIGNUP_OPEN = process.env.EVOLVEA_PARENT_SIGNUP === "open";

/** True when this role may not self-register right now. */
export function signupBlocked(role: "parent" | "therapist", open: boolean = PARENT_SIGNUP_OPEN): boolean {
  return role === "parent" && !open;
}
