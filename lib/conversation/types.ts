/**
 * Parent–child conversation exercises (docs/REDESIGN.md §2).
 *
 * Contract shared by the content layer (P2), the player (P3), the parent area
 * (P5) and the therapist portal (P6). Isomorphic and dependency-free, so it can
 * be imported from server and client code and from `tsx` unit tests.
 *
 * The exercises live in two places:
 * - the DB `exercises` row carries only a compact descriptor
 *   (`ConversationContent`, `content.type === "conversation"`);
 * - the full bilingual text is in the repo
 *   (`content/exercises/conversation/{sk,en}/cv-NN.json`, `ConversationExercise`)
 *   and is loaded server-side by slug (`lib/conversation/content.ts`).
 */

/** How complete the child's answer was. Never a score (DESIGN rules 4/5). */
export type Tier = "strong" | "partial" | "needs";
export const TIERS: readonly Tier[] = ["strong", "partial", "needs"];

/** Question type (PEER/CROWD prompts). */
export type QType = "completion" | "recall" | "open" | "wh" | "distancing";
export const QTYPES: readonly QType[] = ["completion", "recall", "open", "wh", "distancing"];

/** Parent-facing grouping. The DB domain is derived from it (`AREA_DOMAIN`). */
export type Area = "stories" | "logic" | "sounds" | "feelings" | "thinking";
export const AREAS: readonly Area[] = ["stories", "logic", "sounds", "feelings", "thinking"];

/** Languages the exercise text exists in. The UI language `de` falls back to `sk`. */
export type ContentLang = "sk" | "en";
export const CONTENT_LANGS: readonly ContentLang[] = ["sk", "en"];

/**
 * How the player presents the stimulus:
 * - `pictures` — illustrations shown to the child (the stimulus text describes them for the parent);
 * - `read` — a text the parent reads aloud;
 * - `parent` — instructions / word lists meant for the parent only.
 */
export type StimulusKind = "pictures" | "read" | "parent";
export const STIMULUS_KINDS: readonly StimulusKind[] = ["pictures", "read", "parent"];

/** DB `exercise_domain` per area (no migration, REDESIGN §2.2). */
export const AREA_DOMAIN = {
  stories: "narrative",
  logic: "vocabulary",
  sounds: "phonemic_awareness",
  feelings: "guided",
  thinking: "guided",
} as const satisfies Record<Area, string>;

/** `cv-NN` */
export const CONVERSATION_SLUG_RE = /^cv-\d{2}$/;
export const isConversationSlug = (v: unknown): v is string =>
  typeof v === "string" && CONVERSATION_SLUG_RE.test(v);

export interface ModelAnswer {
  tier: Tier;
  /** What a child might say. */
  quote: string;
  /** Why it belongs to this tier. */
  why: string;
  /** What the parent says next ("Povedzte"). */
  next: string;
}

/** `read` = the parent reads it aloud (a word list, the next part of the story); `parent` = for the parent's eyes only. */
export interface QuestionAid {
  kind: "read" | "parent";
  text: string;
}

export interface ConversationQuestion {
  type: QType;
  text: string;
  purpose: string;
  /** What the parent needs at exactly this question, shown under it, so nobody has to go back to the start. */
  aid?: QuestionAid;
  /** 6 model answers, exactly 2 per tier, in tier order. */
  answers: ModelAnswer[];
}

export interface ConversationPicture {
  /** Absolute public path, e.g. `/illustrations/cv/ex06-1.svg`. */
  src: string;
  alt: string;
}

/** One exercise bundle in one language (`content/exercises/conversation/<lang>/<slug>.json`). */
export interface ConversationExercise {
  slug: string;
  /** Exercise number ("Cvičenie 6"). */
  n: number;
  lang: ContentLang;
  area: Area;
  title: string;
  /** Long format label, e.g. "Obrázkový príbeh" (see `formatKind`). */
  format: string;
  ageMin: number;
  ageMax: number;
  /** e.g. "10–15 min" */
  time: string;
  frameworks: string[];
  skills: string[];
  /** "Žiadne" / "None" when nothing is needed (see `materialsOf`). */
  materials: string;
  setup: string;
  stimulusLabel: string;
  stimulus: string;
  questions: ConversationQuestion[];
  wrapup: string;
  /** One sentence for real life this week ("Veta na tento týždeň"): the done screen and the home screen. */
  takeaway?: string;
  research: string;
  stimulusKind: StimulusKind;
  pictures?: ConversationPicture[];
}

/**
 * Lightweight catalog entry (home lists, recommended card, Pokrok titles).
 * Built from the bundle by `loadConversationCatalog(lang)`; carries no question text.
 */
export interface ConversationSummary {
  slug: string;
  n: number;
  lang: ContentLang;
  area: Area;
  title: string;
  format: string;
  ageMin: number;
  ageMax: number;
  time: string;
  skills: string[];
  materials: string;
  stimulusKind: StimulusKind;
  questionCount: number;
  pictureCount: number;
  takeaway?: string;
}

/** DB descriptor in `exercises.content`, member of `ExerciseContent`. */
export interface ConversationContent {
  type: "conversation";
  slug: string;
  area: Area;
  stimulusKind: StimulusKind;
  questionCount: number;
  pictureCount: number;
  /**
   * Never set. Keeps `content.intro` readable on the whole `ExerciseContent`
   * union (every legacy type has an optional intro); the setup text lives in the bundle.
   */
  intro?: never;
}

/** One question of a recorded session (snapshot built server-side from the bundle). */
export interface ConversationAnswerRecord {
  /** Question index. */
  i: number;
  type: QType;
  /** Question text at the time of the session. */
  q: string;
  /** null = no answer recorded (skipped). */
  tier: Tier | null;
  /** Which of the two examples of `tier` the parent actively picked. */
  ex?: 0 | 1;
  /** That example's quote (present together with `ex`). */
  quote?: string;
}

export interface ConversationCounts {
  strong: number;
  partial: number;
  needs: number;
  /** Questions without a recorded answer. */
  skipped: number;
}

/** `sessions.detail.conversation` (REDESIGN §2.6). */
export interface ConversationDetail {
  v: 1;
  slug: string;
  lang: ContentLang;
  area: Area;
  counts: ConversationCounts;
  answers: ConversationAnswerRecord[];
}

/** `content/exercises/conversation/about.<locale>.json` ("O metóde"). */
export interface ConversationAbout {
  intro: string;
  howItWorks: { title: string; body: string }[];
  /** `refs` are 1-based indexes into `references`. */
  pillars: { title: string; body: string; refs: number[] }[];
  principles: string[];
  references: string[];
  /** Web wording: data stored in the EU, visible to the parent and the linked therapist. */
  privacy: string;
  disclaimer: string;
}
