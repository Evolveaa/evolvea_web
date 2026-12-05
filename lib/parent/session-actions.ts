"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { deleteOwnSession, type DeleteSessionResult, type SessionDeleter } from "./session-delete";

/** Pokrok: the parent deletes ONE record of the child (a finished session). See `deleteOwnSession`. */
export async function deleteSessionAction(sessionId: string): Promise<DeleteSessionResult> {
  const supabase = await createClient();
  const res = await deleteOwnSession(supabase as unknown as SessionDeleter, sessionId);
  if (res.ok) revalidatePath("/app", "layout");
  return res;
}
