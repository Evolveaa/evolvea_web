import type { ContentLang } from "./types";

/**
 * Short skill tags for the detail screen (Design v2 SPEC §4 "Detail": chips of at most 22 characters).
 * The exercise content carries full phrases ("Zdôvodňovanie a premýšľanie o vlastnom myslení"). A tag is the
 * first part of the phrase that fits whole: split on the conjunction / ":" / ",", else the parenthesised term
 * ("(metakognícia)"). Only when nothing fits the leading words are cut (never ending on a one-syllable
 * preposition) and such a tag is used only to fill up to 3. Pure and isomorphic.
 */
export const SKILL_TAG_MAX = 22;
const AND: Record<ContentLang, RegExp> = { sk: /\s+a\s+/, en: /\s+and\s+/ };

const capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

export interface ShortSkill {
  text: string;
  /** a whole phrase of the content (not cut) */
  whole: boolean;
}

export function shortSkillOf(skill: string, lang: ContentLang = "sk", max = SKILL_TAG_MAX): ShortSkill {
  const text = skill.replace(/\s+/g, " ").trim();
  const paren = /\(([^)]+)\)/.exec(text)?.[1]?.trim();
  const base = text.replace(/\s*\([^)]*\)/g, "").trim();
  const parts = base
    .split(new RegExp(`${AND[lang].source}|\\s*[:,;]\\s*`))
    .map((p) => p.trim())
    .filter(Boolean);
  // a fragment that starts with a pronoun or preposition ("ich spájanie") is not a name of a skill
  const fit = parts.find((p) => p.length <= max && (p.split(" ")[0]?.length ?? 0) > 3);
  // "Vyčleňovanie prvej" (cut off before its noun) is not a whole phrase
  if (fit) return { text: capital(fit), whole: !/ej$/i.test(fit) };
  if (paren && paren.length <= max) return { text: capital(paren), whole: true };
  const words = (parts[0] ?? base).split(" ");
  let out: string[] = [];
  for (const w of words) {
    if ([...out, w].join(" ").length > max) break;
    out.push(w);
  }
  while (out.length > 1 && out[out.length - 1]!.length <= 3) out = out.slice(0, -1);
  return { text: capital(out.join(" ") || base.slice(0, max)), whole: false };
}

export const shortSkill = (skill: string, lang: ContentLang = "sk", max = SKILL_TAG_MAX) => shortSkillOf(skill, lang, max).text;

/** Up to `limit` distinct short tags: whole phrases first (content order), cut ones only to reach 3. */
export function skillTags(skills: readonly string[], lang: ContentLang = "sk", limit = 4): string[] {
  const all = skills.map((s) => shortSkillOf(s, lang));
  const out: string[] = [];
  const add = (t: string) => {
    if (out.length < limit && !out.some((o) => o.toLocaleLowerCase() === t.toLocaleLowerCase())) out.push(t);
  };
  for (const s of all) if (s.whole) add(s.text);
  for (const s of all) if (!s.whole && out.length < 3) add(s.text);
  return out;
}
