/**
 * next-intl message namespaces (docs/REDESIGN.md §4.7, D10). Each package owns
 * one directory `messages/<ns>/{sk,en,de}.json`; i18n/request.ts merges them
 * into the base `messages/<locale>.json` as `{ ...base, [ns]: file }`.
 * Pure + isomorphic (unit-tested; also used by scripts/check-messages.mjs's
 * expectations).
 */
export const MESSAGE_NAMESPACES = ["ev", "evPlayer", "evLegacy", "evParent", "evTherapist", "evAuth", "evV2", "evHome"] as const;
export type MessageNamespace = (typeof MESSAGE_NAMESPACES)[number];

export type Messages = Record<string, unknown>;

/**
 * Merge namespace files into the base messages. A namespace whose file is
 * missing (`undefined`, package not merged yet) is skipped. A namespace name
 * that equals a base top-level key is an error (it would silently replace it).
 */
export function mergeMessages(base: Messages, namespaces: Partial<Record<string, Messages | undefined>>): Messages {
  const out: Messages = { ...base };
  for (const [ns, file] of Object.entries(namespaces)) {
    if (file === undefined) continue;
    if (Object.prototype.hasOwnProperty.call(base, ns)) {
      throw new Error(`messages: namespace "${ns}" collides with a base top-level key`);
    }
    out[ns] = file;
  }
  return out;
}
