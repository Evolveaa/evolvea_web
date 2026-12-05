"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { ACTIVE_CHILD_COOKIE } from "@/lib/data/parent";
import { createClient } from "@/lib/supabase/server";
import { CODE_LEN, cleanCode } from "@/lib/parent/code";
import { MAX_NAME_LENGTH } from "@/lib/onboarding/child";

/**
 * Server actions of the B2C Profil: add an own child, connect an existing child to a speech therapist by a code,
 * delete the whole account. They call the database functions create_own_child, redeem_invite_for_child and
 * delete_my_account (supabase/migrations/20261205130000_b2c_own_child.sql). The onboarding's first child goes through
 * addOwnChildAction too.
 */

const YEAR = 60 * 60 * 24 * 365;


/* ---------------------------------------------------------------- connect a therapist */

export type ConnectError = "invalid_code" | "already_linked" | "not_your_child" | "only_parent" | "fields" | "unknown";
export type ConnectResult = { ok: true; therapist: string | null } | { ok: false; error: ConnectError };

/** Link the ACTIVE child to a therapist with the therapist's 8-character code (redeem_invite_for_child). */
export async function connectTherapistAction(childId: string, code: string): Promise<ConnectResult> {
  const clean = cleanCode(code);
  if (!childId || clean.length !== CODE_LEN) return { ok: false, error: "fields" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("redeem_invite_for_child", { p_code: clean, p_child_id: childId });
  if (error) {
    for (const known of ["invalid_code", "already_linked", "not_your_child", "only_parent"] as const) {
      if (error.message.includes(known)) return { ok: false, error: known };
    }
    return { ok: false, error: "unknown" };
  }

  // the success moment names the therapist
  let therapist: string | null = null;
  try {
    const { data: child } = await supabase.from("children").select("therapist_id").eq("id", childId).maybeSingle();
    if (child?.therapist_id) {
      const { data: p } = await supabase.from("profiles").select("full_name").eq("id", child.therapist_id).maybeSingle();
      therapist = p?.full_name?.trim() || null;
    }
  } catch {
    /* the name is a nicety, the link is done */
  }
  revalidatePath("/", "layout");
  return { ok: true, therapist };
}

/* ---------------------------------------------------------------- add an own child */

export type AddChildError = "fields" | "too_many_children" | "only_parent" | "unknown";
export type AddChildResult = { ok: true; id: string } | { ok: false; error: AddChildError };

/**
 * A parent adds their own child, no code needed (create_own_child), and switches to it. Used by Profil ("Pridať
 * dieťa": name, year of birth, avatar) and by the onboarding (name or its localized fallback, the year from the age,
 * no avatar → the database default, shown as the id-derived avatar).
 */
export async function addOwnChildAction(input: { name: string; birthYear: number | null; avatar?: string | null }): Promise<AddChildResult> {
  const name = input.name.trim();
  const year = input.birthYear;
  if (!name || name.length > MAX_NAME_LENGTH) return { ok: false, error: "fields" };
  if (year !== null && (!Number.isInteger(year) || year < 2005 || year > 2030)) return { ok: false, error: "fields" };
  const avatar = input.avatar && /^a[1-9]$/.test(input.avatar) ? input.avatar : undefined;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_own_child", { p_first_name: name, p_birth_year: year ?? undefined, p_avatar: avatar });
  if (error || typeof data !== "string") {
    const msg = error?.message ?? "";
    if (msg.includes("too_many_children")) return { ok: false, error: "too_many_children" };
    if (msg.includes("only_parent")) return { ok: false, error: "only_parent" };
    if (msg.includes("invalid_")) return { ok: false, error: "fields" };
    return { ok: false, error: "unknown" };
  }
  const store = await cookies();
  store.set(ACTIVE_CHILD_COOKIE, data, { path: "/", maxAge: YEAR, sameSite: "lax" });
  revalidatePath("/", "layout");
  return { ok: true, id: data };
}

/* ---------------------------------------------------------------- delete the account */

export type DeleteAccountResult = { ok: true } | { ok: false; error: "only_parent" | "unknown" };

/**
 * Delete the signed-in parent's whole account (delete_my_account: profile, children, sessions, messages, recordings).
 * Afterwards the local session is dropped; the caller navigates to the landing page.
 */
export async function deleteAccountAction(): Promise<DeleteAccountResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { ok: false, error: error.message.includes("only_parent") ? "only_parent" : "unknown" };
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    /* the user no longer exists; the cookies are cleared below either way */
  }
  // never rely on signOut alone: drop the Supabase auth cookies (sb-…, also the chunked .0/.1 ones) and the active
  // child explicitly. The per-child draft and age cookies are cleared by the client (clearAllDrafts).
  const store = await cookies();
  for (const c of store.getAll()) if (c.name.startsWith("sb-")) store.delete(c.name);
  store.delete(ACTIVE_CHILD_COOKIE);
  return { ok: true };
}
