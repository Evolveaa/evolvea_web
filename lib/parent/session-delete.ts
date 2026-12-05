import { isUuid } from "@/lib/conversation/uuid";

export type DeleteSessionResult = { ok: true } | { ok: false; error: "invalid" | "notFound" | "unknown" };

/** The slice of the Supabase client the deletion needs (so it can be tested with a plain object). */
export interface SessionDeleter {
  auth: { getUser(): Promise<{ data: { user: { id: string } | null } }> };
  from(table: "sessions"): {
    delete(): { eq(column: "id", value: string): { select(columns: "id"): PromiseLike<{ data: { id: string }[] | null; error: unknown }> } };
  };
}

/**
 * Deletes ONE session of the signed-in parent's child. RLS `sessions_delete` (is_parent_of) is the real guard: a
 * foreign or unknown id deletes nothing, which the returned rows reveal (`notFound`). Speech captures hang on the
 * session with `on delete cascade`.
 */
export async function deleteOwnSession(supabase: SessionDeleter, sessionId: string): Promise<DeleteSessionResult> {
  if (!isUuid(sessionId)) return { ok: false, error: "invalid" };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unknown" };
  const { data, error } = await supabase.from("sessions").delete().eq("id", sessionId).select("id");
  if (error) return { ok: false, error: "unknown" };
  if (!data || data.length === 0) return { ok: false, error: "notFound" };
  return { ok: true };
}
