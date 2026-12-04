const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Canonical textual UUID (any version). */
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);
