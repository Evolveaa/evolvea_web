/**
 * The age chip of Cvičenia is remembered per child (a cookie, so the server renders the right list from the first
 * paint, like the draft hint). Without a stored choice the default is derived from the child's birth year
 * (lib/conversation/age.ts). Holds only "6".."12" or "all".
 */
export const ageCookieName = (childId: string) => `evage_${childId.replace(/[^a-f0-9-]/gi, "")}`;

export const AGE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
