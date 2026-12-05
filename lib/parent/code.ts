/** Therapist invite codes: 8 characters, A–Z and 0–9 (`generate_invite_code`), shown as 8 boxes in 2 groups of 4. */
export const CODE_LEN = 8;

/**
 * Upper-case, keep only A–Z and 0–9 (spaces, dashes and look-alike punctuation from a pasted e-mail disappear), at
 * most CODE_LEN characters.
 */
export function cleanCode(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, CODE_LEN);
}

/** The code is long enough to send. */
export const codeComplete = (code: string): boolean => code.length === CODE_LEN;
