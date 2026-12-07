/**
 * Routes of the parent area that several screens link to (isomorphic: server pages and client components).
 */

/** "Ako to funguje" (the method page), under Profil. */
export const METHOD_HREF = "/app/profile/about";

/** "Súkromie a údaje", under Profil: what is stored, the full policy, the contact and the two deletions. */
export const PRIVACY_HREF = "/app/profile/privacy";

/**
 * How many scientific sources the method page cites, when the real number (the `references` of
 * content/exercises/conversation/about.<locale>.json, `loadConversationAbout`) is not at hand, e.g. in the client
 * shell. tests/v2-routes.test.ts keeps it equal to the content.
 */
export const METHOD_SOURCE_COUNT = 13;
