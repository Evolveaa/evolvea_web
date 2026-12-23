import type { ContentLang, ConversationExercise } from "@/lib/conversation/types";

/**
 * Pure text helpers of the conversation player (port of
 * evolvea_app/src/components/player/text.tsx and Pictures.tsx). Isomorphic,
 * no React, so they can be unit-tested with tsx.
 */

/** Wrap spoken words in the content language's quotation marks („…“ / “…”), unless already quoted. */
export function quote(lang: ContentLang, s: string): string {
  const text = s.trim();
  if (/^[„“"‚'«]/.test(text)) return text;
  // speech inside the quoted line takes the inner marks ‚…‘ (never „…“ inside „…“)
  const inner = lang === "sk" ? text.replace(/„([^“„]*)“/g, "‚$1‘") : text.replace(/“([^”“]*)”/g, "‘$1’");
  return lang === "sk" ? `„${inner}“` : `“${inner}”`;
}

/**
 * A story is read aloud: dialogue gets its own paragraphs. Split only
 *  - before a quote that follows narration (the speaker changes from the narrator to a character),
 *  - before a quote that directly follows another closed quote (another speaker answers),
 *  - before narration that follows a closed quote line (`„Porozmýšľajme spolu.“ Rozprávali sa…`).
 * Never between a quote and its own attribution, nor between two quoted sentences of one speaker
 * (`„Neboj sa,“ povedala láskavo. „Porozmýšľajme spolu.“` stays one paragraph). Blank lines the author already wrote stay.
 */
export function splitDialogue(text: string): string {
  return text
    .split(/(\n[ \t]*\n)/)
    .map((chunk, i) => (i % 2 ? chunk : splitChunk(chunk)))
    .join("");
}

function splitChunk(chunk: string): string {
  const out: string[] = [];
  let start = 0;
  for (const m of chunk.matchAll(/([.!?…“”])[ \t]+(?=([„“](?!\s))|(\p{Lu}))/gu)) {
    const end = (m.index ?? 0) + 1;
    const cur = chunk.slice(start, end);
    const closed = m[1] === "“" || m[1] === "”";
    const endedSentence = !closed || /[.!?…]$/.test(cur.slice(0, -1));
    const startsWithQuote = /^[„“‚‘]/.test(cur);
    const split = m[2] ? (closed ? endedSentence : !startsWithQuote) : closed && endedSentence && startsWithQuote;
    if (!split) continue;
    out.push(cur);
    start = end + m[0].length - 1;
  }
  out.push(chunk.slice(start));
  return out.join("\n\n");
}

/** `ev` key of the stimulus step name in the top bar ("Príbeh", "Hádanka", "Hra", "Obrázok", "Úvaha"). */
export type StimulusStepKey = "stimulus.picture" | "stimulus.puzzle" | "stimulus.game" | "stimulus.reflection" | "stimulus.story";

export function stimulusKey(ex: Pick<ConversationExercise, "stimulusKind" | "stimulusLabel" | "format">): StimulusStepKey {
  if (ex.stimulusKind === "pictures") return "stimulus.picture";
  const label = `${ex.stimulusLabel} ${ex.format}`.toLowerCase();
  if (/hádank|záhad|puzzle|riddle/.test(label)) return "stimulus.puzzle";
  if (/\bhra\b|slovná hra|game/.test(label)) return "stimulus.game";
  if (/reflex|úvah|plánov|reflection|planning|rodiča|parent/.test(label)) return "stimulus.reflection";
  return "stimulus.story";
}

/* ------------------------------------------------------------------ rich text */

export type RichBlock =
  | { kind: "p"; lines: string[] }
  | { kind: "h"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[] };

const BULLET = /^\s*[-•–]\s+/;
const NUMBERED = /^\s*(\d+)[.)]\s+/;

/** mostly upper-case short line → a heading ("1. FÁZA: VYTLIESKAVANIE SLABÍK", "MAPA POKLADU") */
function isHeading(line: string): boolean {
  const letters = line.replace(/[^\p{L}]/gu, "");
  if (letters.length < 4 || line.length > 80) return false;
  const upper = letters.replace(/[^\p{Lu}]/gu, "").length;
  return upper / letters.length > 0.7;
}

/** short label line that introduces what follows ("Stopy:", "Podozriví:", "Fázy slovnej hry:", "Ako hrať:") */
const isSubhead = (line: string) => line.length <= 30 && /\p{L}.*:$/u.test(line);

/**
 * Parse plain content text into paragraphs, headings and lists, preserving the author's line breaks:
 * blank line = new paragraph, "- " / "• " = bullet list, "1. " = numbered list (unless the line is a heading).
 * A short line ending with ":" that is followed by more text (a list, lines or the next paragraph) is a subhead.
 */
export function parseRich(text: string): RichBlock[] {
  const blocks: RichBlock[] = [];
  const paras = text.replace(/\r/g, "").split(/\n\s*\n/);
  paras.forEach((para, pi) => {
    const lines = para
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const morePara = paras.slice(pi + 1).some((x) => x.trim());
    let p: string[] = [];
    let list: { kind: "ul" | "ol"; items: string[] } | null = null;
    const flushP = () => {
      if (p.length) blocks.push({ kind: "p", lines: p });
      p = [];
    };
    const flushList = () => {
      if (list) blocks.push(list);
      list = null;
    };
    lines.forEach((line, li) => {
      if (isHeading(line) || (isSubhead(line) && (li < lines.length - 1 || morePara))) {
        flushP();
        flushList();
        blocks.push({ kind: "h", text: line });
      } else if (BULLET.test(line) || NUMBERED.test(line)) {
        const kind = BULLET.test(line) ? "ul" : "ol";
        flushP();
        if (list && list.kind !== kind) flushList();
        if (!list) list = { kind, items: [] };
        list.items.push(line.replace(kind === "ul" ? BULLET : NUMBERED, ""));
      } else {
        flushList();
        p.push(line);
      }
    });
    flushP();
    flushList();
  });
  return blocks;
}

/** "Slová: pes, zajac" → ["Slová", "pes, zajac"] (short label before a colon), else null. */
export function splitLabel(line: string): [string, string] | null {
  const m = /^([^:]{2,28}):\s+(.+)$/.exec(line);
  if (!m || /[.!?]/.test(m[1])) return null;
  return [m[1], m[2]];
}

/* ------------------------------------------------------------------ picture descriptions */

const MARKER = /(^|\s)(Obrázok|Picture|Panel|Image|Frame|SADA|Sada|SET|Set)\s+(\d+)\s*[:.]\s*/g;
const STRIP = /^(Obrázok|Picture|Panel|Image|Frame|SADA|Sada|SET|Set)$/i;

/**
 * Split the parent's picture description into one text per panel ("Obrázok 1: …", "Panel 2: …",
 * "SADA 3: …"). Text after the last panel's paragraph (a general note) is returned as `general`.
 * If the markers do not match the number of panels, every panel gets the whole text.
 */
export function splitPictureText(text: string, count: number): { panels: string[]; general: string } {
  const marks = [...text.matchAll(MARKER)];
  const ok = count > 1 && marks.length === count && marks.every((m, i) => Number(m[3]) === i + 1);
  if (!ok) return { panels: Array<string>(Math.max(count, 1)).fill(text.trim()), general: "" };
  const panels: string[] = [];
  let general = "";
  marks.forEach((m, i) => {
    const start = (m.index ?? 0) + m[1].length;
    const end = i + 1 < marks.length ? (marks[i + 1].index ?? text.length) : text.length;
    let chunk = text.slice(start, end).trim();
    if (i === marks.length - 1) {
      const cut = chunk.search(/\n\s*\n/);
      if (cut > 0) {
        general = chunk.slice(cut).trim();
        chunk = chunk.slice(0, cut).trim();
      }
    }
    if (STRIP.test(m[2])) chunk = chunk.slice(m[0].length - m[1].length).trim();
    panels.push(chunk);
  });
  const pre = text.slice(0, marks[0].index ?? 0).trim();
  // keep a preamble only when it is real prose (not a title line like "Opis obrázkov – …")
  if (pre && /[.!?]\s|[.!?]$/.test(pre)) general = general ? `${pre}\n\n${general}` : pre;
  return { panels, general };
}

/* ------------------------------------------------------------------ which picture a question is about */

const ORDINALS: [RegExp, number][] = [
  [/prv|first/, 1],
  [/druh|second|two\b/, 2],
  [/tre[tť]|third|three\b/, 3],
  [/štvrt|fourth|four\b/, 4],
  [/piat|fifth|five\b/, 5],
  [/šiest|sixth|six\b/, 6],
];
const WORD = "(?:obrázk\\p{L}*|obrázok|sad\\p{L}|pictures?|images?|panels?|sets?)";
/** "obrázky 3 a 4", "na obrázku 6", "sadu 2", "Set 5", "picture 6" */
const NUMBERED_REF = new RegExp(`${WORD}\\s+(\\d+)`, "iu");
/** "na treťom obrázku", "poslednom obrázku", "the first picture", "picture two" */
const ORDINAL_BEFORE = new RegExp(
  `(prv|druh|tre[tť]|štvrt|piat|šiest|posledn|first|second|third|fourth|fifth|sixth|last)\\p{L}*\\s+${WORD}`,
  "iu",
);
const ORDINAL_AFTER = new RegExp(`${WORD}\\s+(one|two|three|four|five|six)\\b`, "iu");

/**
 * Which picture a question talks about (0-based), from its wording: "na druhom obrázku" → 1,
 * "obrázky 3 a 4" → 2, "Pri sade 5" → 4, "the last picture" → last. No reference → 0.
 * Only ordinals next to a picture word count, so "Čo by si ucítil ako prvé?" stays at the default.
 */
export function pictureOfQuestion(text: string, count: number): number {
  const clamp = (n: number) => Math.max(0, Math.min(count - 1, n - 1));
  const num = NUMBERED_REF.exec(text);
  if (num) return clamp(Number(num[1]));
  const ord = ORDINAL_BEFORE.exec(text) ?? ORDINAL_AFTER.exec(text);
  if (ord) {
    const w = ord[1].toLowerCase();
    if (/^(posledn|last)/.test(w)) return count - 1;
    const hit = ORDINALS.find(([re]) => re.test(w));
    if (hit) return clamp(hit[1]);
  }
  return 0;
}

/* ------------------------------------------------------------------ materials */

const NO_MATERIALS = /^\s*(žiadne|none|nothing|no materials needed)\.?\s*$/i;
/** "Nič netreba, …" / "Nothing needed: …" reads on its own, without "Pripravte si:" */
const NOTHING_NEEDED = /^\s*(nič netreba|nothing needed)/i;

/**
 * What the intro asks the parent to prepare: null (nothing), the materials text as is
 * ("Nič netreba, …"), or `{ materials }` to be wrapped in "Pripravte si: {materials}".
 */
export function prepareOf(materials: string): null | { text: string } | { materials: string } {
  const m = materials.trim();
  if (!m || NO_MATERIALS.test(m)) return null;
  if (NOTHING_NEEDED.test(m)) return { text: m };
  return { materials: m };
}

/* ------------------------------------------------------------------ typography */

/** A single-letter Slovak preposition / conjunction never ends a line: "Slovná hra: rýmy a slabiky" → "… a\u00a0slabiky". */
export function nbspShort(s: string): string {
  return s.replace(/(^|\s)([aiksvzouAIKSVZOU])\s+(?=\S)/g, "$1$2\u00a0");
}

/* ------------------------------------------------------------------ parent guide with a story inside */

export interface GuidePart {
  /** true: read this part aloud; false: for the parent only */
  aloud: boolean;
  text: string;
}

/** "PRÍBEH (prečítajte nahlas)", "STORY (read aloud)", "AKO SA HRÁ (pre vás)", "PRÍPRAVA" on a line of its own */
const GUIDE_HEAD = /^(\p{Lu}[\p{Lu} ]{3,}?)(?:\s*\(([^)]+)\))?$/u;

/**
 * A game's guide can carry a short story to read aloud next to the rules that are for the parent only. The two must
 * not share one label, so the text is cut at its headings: the story part loses its heading (the label says it), the
 * others keep theirs without the note in brackets. A guide without such a story comes back whole, as one part.
 */
export function splitGuide(text: string): GuidePart[] {
  const parts: GuidePart[] = [];
  for (const line of text.replace(/\r/g, "").split("\n")) {
    const m = GUIDE_HEAD.exec(line.trim());
    if (m) {
      const aloud = /nahlas|aloud|vorlesen/i.test(m[2] ?? "");
      parts.push({ aloud, text: aloud ? "" : m[1] });
    } else if (parts.length) parts[parts.length - 1].text += `\n${line}`;
    else parts.push({ aloud: false, text: line });
  }
  if (!parts.some((x) => x.aloud)) return [{ aloud: false, text }];
  return parts.map((x) => ({ ...x, text: x.text.trim() })).filter((x) => x.text);
}
