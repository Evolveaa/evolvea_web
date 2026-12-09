/**
 * Waiting-list logic that has nothing to do with Next.js, so it can be unit-tested
 * with a mocked database client (tests/waitlist.test.ts): input validation and
 * sanitising, the per-IP throttle, mapping database errors, e-mail typo hints.
 * The "use server" entry point (lib/waitlist/actions.ts) only wires real
 * dependencies into joinCore().
 */

/** Interest keys the database accepts (older entries; the form no longer asks). */
export const INTEREST_KEYS = ["stories", "logic", "feelings", "sounds", "thinking", "slp"] as const;
export type InterestKey = (typeof INTEREST_KEYS)[number];

export const LOCALES = ["sk", "en", "de"] as const;
export type WaitlistLocale = (typeof LOCALES)[number];

/** Same shape check on client and server (the database has a looser one of its own). */
export const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
export const MAX_EMAIL = 254;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return email.length > 0 && email.length <= MAX_EMAIL && EMAIL_RE.test(email);
}

/** Common typos of popular mail domains → what the person most likely meant. */
export const TYPO_DOMAINS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.sk": "gmail.com",
  "gamil.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gnail.com": "gmail.com",
  "azet.com": "azet.sk",
  "centrum.com": "centrum.sk",
  "yahoo.co": "yahoo.com",
  "yaho.com": "yahoo.com",
  "outlok.com": "outlook.com",
  "outlook.co": "outlook.com",
  "hotmial.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmail.co": "hotmail.com",
};

/** The address with a corrected domain, or null when the domain looks fine. */
export function suggestEmail(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 1) return null;
  const fixed = TYPO_DOMAINS[email.slice(at + 1)];
  return fixed ? `${email.slice(0, at)}@${fixed}` : null;
}

/**
 * Version of the consent context the visitor saw: the privacy notice (/sukromie) and the
 * "Ochrana súkromia" link under the waiting-list form (messages evHome wl.consentLink).
 * Set on the server and stored in p_source.consent so we can show what was agreed to (GDPR art. 7(1)).
 * Bump it whenever the privacy notice or the text around the form's privacy link changes in substance.
 */
export const CONSENT_VERSION = "2026-12-06.2";

/** EVOLVEA_WAITLIST_DRY is honoured outside production only (a copied Preview value must not drop real sign-ups). */
export function isDry(env: Record<string, string | undefined>): boolean {
  return env.EVOLVEA_WAITLIST_DRY === "1" && env.VERCEL_ENV !== "production";
}

export interface JoinSource {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  referrer?: string;
  placement?: string;
}

export interface JoinInput {
  email: string;
  age?: number | null;
  interests?: string[];
  /** share code from ?od= */
  ref?: string | null;
  source?: JoinSource;
  /** honeypot: real people leave it empty */
  hp?: string;
}

/**
 * What the form sends: only the e-mail, the honeypot, the share code and where the
 * visitor came from. Age and interests are not asked any more (the database and
 * `JoinInput` still accept them for older entries, so no migration is needed).
 */
export function buildJoinInput(v: {
  email: string;
  hp: string;
  ref: string | null;
  source: JoinSource;
  placement: string;
}): JoinInput {
  return { email: v.email, ref: v.ref, source: { ...v.source, placement: v.placement }, hp: v.hp };
}

export type JoinError = "invalid" | "rate" | "unknown";
export type JoinResult = { status: "joined"; code: string } | { error: JoinError };

const SOURCE_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
const PLACEMENTS = ["hero", "closing", "register"];

const clip = (v: unknown, max: number): string | undefined => {
  if (typeof v !== "string") return undefined;
  const s = v.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, max);
  return s || undefined;
};

/** utm_* tags, the referring page (origin + path, no query) and where the form sat. */
export function sanitizeSource(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof raw !== "object" || raw === null) return out;
  const src = raw as Record<string, unknown>;
  for (const k of SOURCE_KEYS) {
    const v = clip(src[k], 100);
    if (v) out[k] = v;
  }
  const ref = clip(src.referrer, 300);
  if (ref) {
    try {
      const u = new URL(ref);
      if (u.protocol === "http:" || u.protocol === "https:") out.referrer = (u.origin + u.pathname).slice(0, 200);
    } catch {
      /* not a URL — drop it */
    }
  }
  const place = clip(src.placement, 20);
  if (place && PLACEMENTS.includes(place)) out.placement = place;
  return out;
}

/** A share code is lowercase letters/digits; anything else is dropped. */
export function sanitizeRef(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim().toLowerCase();
  return /^[a-z0-9]{4,16}$/.test(s) ? s : null;
}

export function sanitizeAge(raw: unknown): number | null {
  const n = typeof raw === "number" ? raw : typeof raw === "string" ? Number(raw) : NaN;
  return Number.isInteger(n) && n >= 3 && n <= 15 ? n : null;
}

export function sanitizeInterests(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const allowed = new Set<string>(INTEREST_KEYS);
  return [...new Set(raw.filter((v): v is string => typeof v === "string" && allowed.has(v)))];
}

export function asLocale(raw: string | null | undefined): WaitlistLocale {
  return (LOCALES as readonly string[]).includes(raw ?? "") ? (raw as WaitlistLocale) : "sk";
}

/** Postgres/PostgREST error → what the UI can say. */
export function mapRpcError(err: { code?: string; message?: string } | null | undefined): JoinError {
  const code = err?.code ?? "";
  const msg = err?.message ?? "";
  if (code === "22023" || /invalid_email/.test(msg)) return "invalid";
  if (code === "54000" || /rate_limited/.test(msg)) return "rate";
  return "unknown";
}

/**
 * Sliding-window throttle. Returns true when the call is allowed (and records it).
 * In memory per server instance — a cheap brake against a script hammering the
 * form; the database function carries the real global limit.
 */
export function allow(store: Map<string, number[]>, key: string, now: number, limit: number, windowMs: number): boolean {
  const recent = (store.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    store.set(key, recent);
    return false;
  }
  recent.push(now);
  store.set(key, recent);
  // keep the map from growing without bound
  if (store.size > 5000) for (const k of store.keys()) { store.delete(k); if (store.size <= 2500) break; }
  return true;
}

export const THROTTLE_LIMIT = 10;
export const THROTTLE_WINDOW_MS = 60_000;

export type RpcFn = (
  fn: string,
  args: Record<string, unknown>,
) => PromiseLike<{ data: unknown; error: { code?: string; message?: string } | null }>;

export interface JoinDeps {
  rpc: RpcFn;
  locale: WaitlistLocale;
  /** client address for the throttle (empty = not throttled) */
  ip: string;
  store: Map<string, number[]>;
  now: number;
  /** EVOLVEA_WAITLIST_DRY: validate, but answer without touching the database */
  dry?: boolean;
}

const CODE_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const fakeCode = () => Array.from({ length: 8 }, () => CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)]).join("");

export async function joinCore(raw: unknown, deps: JoinDeps): Promise<JoinResult> {
  if (typeof raw !== "object" || raw === null) return { error: "invalid" };
  const input = raw as Record<string, unknown>;

  // honeypot: look like a success, store nothing
  if (typeof input.hp === "string" && input.hp.trim() !== "") return { status: "joined", code: fakeCode() };

  const email = typeof input.email === "string" ? normalizeEmail(input.email) : "";
  if (!isValidEmail(email)) return { error: "invalid" };

  if (deps.ip && !allow(deps.store, deps.ip, deps.now, THROTTLE_LIMIT, THROTTLE_WINDOW_MS)) return { error: "rate" };

  if (deps.dry) return { status: "joined", code: "demo1234" };

  try {
    const { data, error } = await deps.rpc("join_waitlist", {
      p_email: email,
      p_child_age: sanitizeAge(input.age),
      p_interests: sanitizeInterests(input.interests),
      p_locale: deps.locale,
      p_ref: sanitizeRef(input.ref),
      p_source: { ...sanitizeSource(input.source), consent: CONSENT_VERSION },
    });
    if (error) return { error: mapRpcError(error) };
    const d = data as { status?: unknown; code?: unknown } | null;
    if (d && (d.status === "joined" || d.status === "already") && typeof d.code === "string" && d.code) {
      // "already" is not revealed: a known address looks exactly like a new one (no e-mail enumeration)
      return { status: "joined", code: d.code };
    }
    return { error: "unknown" };
  } catch {
    return { error: "unknown" };
  }
}
