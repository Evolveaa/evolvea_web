/**
 * Pure helpers of the admin console (/admin): formatting, source labels, CSV, paging, chart scale.
 * No I/O here, so tests/admin.test.ts covers all of it.
 */

export const ADMIN_TZ = "Europe/Bratislava";
export const PAGE_SIZE = 100;

/** "7. 12. 2026 14:05" in Bratislava time; "—" for a missing or invalid value. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const parts = new Intl.DateTimeFormat("sk-SK", {
    timeZone: ADMIN_TZ,
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const p = (t: string) => parts.find((x) => x.type === t)?.value ?? "";
  return `${p("day")}. ${p("month")}. ${p("year")} ${p("hour")}:${p("minute")}`;
}

/** Day key (yyyy-mm-dd) of an instant in Bratislava time. */
function dayKey(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ADMIN_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** "Dnes 18:42", "Včera 21:13", "7. 12. 20:37" (with the year when it is not this year); "—" for a missing value. */
export function formatDateRel(value: string | null | undefined, now: Date = new Date()): string {
  const full = formatDateTime(value);
  if (full === "—") return full;
  const d = new Date(value as string);
  const time = full.split(" ").pop() as string;
  const key = dayKey(d);
  if (key === dayKey(now)) return `Dnes ${time}`;
  if (key === dayKey(new Date(now.getTime() - 24 * 3600 * 1000))) return `Včera ${time}`;
  const [day, month, year] = full.split(" ");
  void year;
  const sameYear = key.slice(0, 4) === dayKey(now).slice(0, 4);
  return sameYear ? `${day} ${month} ${time}` : full;
}

/** "7. 12. 2026" in Bratislava time. */
export function formatDate(value: string | null | undefined): string {
  const s = formatDateTime(value);
  return s === "—" ? s : s.split(" ").slice(0, 3).join(" ");
}

/** "2026-12-07 14:05" in Bratislava time: sorts and parses the same in every Excel locale (CSV export). */
export function formatIsoLocal(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ADMIN_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const p = (t: string) => parts.find((x) => x.type === t)?.value ?? "";
  return `${p("year")}-${p("month")}-${p("day")} ${p("hour")}:${p("minute")}`;
}

/** "7. 12." for a yyyy-mm-dd day key (chart axis). */
export function formatDayShort(day: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  return m ? `${Number(m[3])}. ${Number(m[2])}.` : day;
}

/** Test rows: plus-addressed QA mailboxes (+test, the stuodstrelovaci+… QA family) and our own domain. */
export function isTestEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const e = email.trim().toLowerCase();
  return /^[^@]*\+test[^@]*@/.test(e) || /^stuodstrelovaci\+/.test(e) || e.endsWith("@evolvea.sk");
}

type Source = Record<string, unknown> | null | undefined;
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

function hostOf(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname === "/" ? "" : u.pathname;
    return u.host.replace(/^www\./, "") + path;
  } catch {
    return url;
  }
}

/** Human-readable origin of a sign-up: utm tags first ("instagram · social · jar"), else the referrer, else "—". */
export function formatSource(source: Source): string {
  if (!source || typeof source !== "object") return "—";
  const utm = [str(source.utm_source), str(source.utm_medium), str(source.utm_campaign)].filter(Boolean);
  if (utm.length) return utm.join(" · ");
  const ref = str(source.referrer);
  if (ref) return hostOf(ref);
  return "—";
}

/** One CSV cell: quoted when it holds the separator, a quote or a line break; spreadsheet formulas are neutralised. */
export function csvCell(value: unknown, sep = ";"): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (s.includes(sep) || /["\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** CSV text: UTF-8 BOM (Excel), ";" separator, CRLF rows. */
export function buildCsv(header: string[], rows: unknown[][], sep = ";"): string {
  const line = (cells: unknown[]) => cells.map((c) => csvCell(c, sep)).join(sep);
  return "﻿" + [line(header), ...rows.map(line)].join("\r\n") + "\r\n";
}

export interface WaitlistRow {
  email: string;
  created_at: string;
  locale: string | null;
  code: string | null;
  referred_by: string | null;
  referrer_email: string | null;
  referrals: number;
  source: Record<string, unknown> | null;
  child_age: number | null;
  interests: string[] | null;
  total: number;
}

export const WAITLIST_CSV_HEADER = ["E-mail", "Dátum a čas", "Jazyk", "Odkiaľ", "Pozval ho", "Pozvaní", "Kód", "Test"];

export function waitlistCsvRow(r: WaitlistRow): unknown[] {
  return [
    r.email,
    formatIsoLocal(r.created_at),
    r.locale ?? "",
    formatSource(r.source) === "—" ? "" : formatSource(r.source),
    r.referrer_email ?? "",
    r.referrals,
    r.code ?? "",
    isTestEmail(r.email) ? "áno" : "",
  ];
}

/** Page number from ?strana=, clamped to >= 1. */
export function parsePage(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

/** Search term from ?q=, trimmed and bounded (the RPC matches it as a substring). */
export function parseQuery(value: string | string[] | undefined): string {
  const raw = (Array.isArray(value) ? value[0] : value) ?? "";
  return raw.trim().slice(0, 100);
}

export function pageCount(total: number, size = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / size));
}

/** "101–200 z 345" */
export function rangeLabel(page: number, total: number, size = PAGE_SIZE): string {
  if (total === 0) return "0";
  const from = (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  return `${from}–${to} z ${total}`;
}

/** Bar heights (0..1) for the 30-day chart; the tallest bar is 1, zero stays 0. */
export function barHeights(values: number[]): number[] {
  const max = Math.max(0, ...values);
  return values.map((v) => (max === 0 ? 0 : v / max));
}

/** Query string for the list pages: only the non-empty parts. */
export function listHref(base: string, params: { q?: string; strana?: number }): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.strana && params.strana > 1) sp.set("strana", String(params.strana));
  const qs = sp.toString();
  return qs ? `${base}?${qs}` : base;
}
