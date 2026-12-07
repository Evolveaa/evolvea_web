import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PAGE_SIZE, type WaitlistRow } from "./format";

type Rpc = (fn: string, args?: Record<string, unknown>) => PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>;

async function rpcClient() {
  const supabase = await createClient();
  return { supabase, rpc: ((fn, args) => (supabase as unknown as { rpc: Rpc }).rpc(fn, args)) as Rpc };
}

/** The signed-in admin, or null for everyone else (signed out, not an admin, or the RPC failing). Deduped per request. */
export const getAdmin = cache(async (): Promise<{ id: string; email: string } | null> => {
  const { supabase, rpc } = await rpcClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await rpc("is_admin");
  if (error || data !== true) return null;
  return { id: user.id, email: user.email ?? "" };
});

/** Every admin page and route starts here: anyone else gets the normal 404 (the console is not advertised). */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) notFound();
  return admin;
}

export interface Overview {
  waitlist_total: number;
  waitlist_today: number;
  waitlist_7d: number;
  waitlist_referred: number;
  parents: number;
  therapists: number;
  children: number;
  sessions_done: number;
  sessions_7d: number;
  waitlist_by_day: { day: string; n: number }[];
}

export async function loadOverview(): Promise<Overview> {
  const { rpc } = await rpcClient();
  const { data, error } = await rpc("admin_overview");
  if (error) throw new Error(`admin_overview: ${error.message}`);
  return data as Overview;
}

export async function loadWaitlist(q: string, page: number, size = PAGE_SIZE): Promise<{ rows: WaitlistRow[]; total: number }> {
  const { rpc } = await rpcClient();
  const { data, error } = await rpc("admin_waitlist", { p_search: q || null, p_limit: size, p_offset: (page - 1) * size });
  if (error) throw new Error(`admin_waitlist: ${error.message}`);
  const rows = ((data as WaitlistRow[] | null) ?? []).map((r) => ({ ...r, total: Number(r.total) }));
  return { rows, total: rows[0]?.total ?? 0 };
}

/** Every matching row (export): pages of 1000 until the total is covered. */
export async function loadAllWaitlist(q: string): Promise<WaitlistRow[]> {
  const out: WaitlistRow[] = [];
  const size = 1000;
  for (let page = 1; page <= 50; page++) {
    const { rows, total } = await loadWaitlist(q, page, size);
    out.push(...rows);
    if (out.length >= total || rows.length === 0) break;
  }
  return out;
}

export interface UserRow {
  id: string;
  email: string | null;
  role: string;
  full_name: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  children: number;
  sessions_done: number;
  last_session_at: string | null;
  is_admin: boolean;
  total: number;
}

/** Every account (pages of 1000), for totals the overview RPC does not split by test accounts. */
export async function loadAllUsers(): Promise<UserRow[]> {
  const { rpc } = await rpcClient();
  const out: UserRow[] = [];
  const size = 1000;
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await rpc("admin_users", { p_search: null, p_limit: size, p_offset: (page - 1) * size });
    if (error) throw new Error(`admin_users: ${error.message}`);
    const rows = ((data as UserRow[] | null) ?? []).map((r) => ({ ...r, total: Number(r.total) }));
    out.push(...rows);
    if (rows.length === 0 || out.length >= rows[0].total) break;
  }
  return out;
}

export async function loadUsers(q: string, page: number): Promise<{ rows: UserRow[]; total: number }> {
  const { rpc } = await rpcClient();
  const { data, error } = await rpc("admin_users", { p_search: q || null, p_limit: PAGE_SIZE, p_offset: (page - 1) * PAGE_SIZE });
  if (error) throw new Error(`admin_users: ${error.message}`);
  const rows = ((data as UserRow[] | null) ?? []).map((r) => ({ ...r, total: Number(r.total) }));
  return { rows, total: rows[0]?.total ?? 0 };
}
