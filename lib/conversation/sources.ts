/**
 * Research sources shown as author chips on the exercise detail (Design v2 SPEC §2, §4): only works that are in
 * `content/exercises/conversation/about.*.json` ("references") may be cited. An exercise names its methods in
 * `frameworks`; each method maps to the author(s) the method page credits it to. Pure and isomorphic.
 */
export type SourceId = "whitehurst" | "stein" | "wood" | "vygotsky" | "flavell" | "eef" | "elkonin" | "mikulajova";

/** Year of the cited work (about.*.json references 1, 4, 6, 5, 10, 9, 12, 11). */
export const SOURCE_YEAR: Record<SourceId, number> = {
  whitehurst: 1988,
  stein: 1979,
  wood: 1976,
  vygotsky: 1978,
  flavell: 1979,
  eef: 2021,
  elkonin: 1973,
  mikulajova: 2012,
};

/** method → [main source, supporting source…] (sk and en names of the methods) */
const METHODS: { test: RegExp; sources: SourceId[] }[] = [
  { test: /dialog|crowd|peer/i, sources: ["whitehurst"] },
  { test: /gramatik\w* príbehu|story grammar/i, sources: ["stein"] },
  { test: /zón\w* najbližšieho|zone of proximal|scaffold|postupn\w* opor/i, sources: ["wood", "vygotsky"] },
  { test: /metakogn|metacogn/i, sources: ["eef", "flavell"] },
  { test: /fonemat|phonem|eľkonin|elkonin/i, sources: ["elkonin", "mikulajova"] },
];

/** Sources of an exercise: every method's main source first, then the supporting ones; at most `limit`. */
export function sourcesFor(frameworks: readonly string[], limit = 4): SourceId[] {
  const main: SourceId[] = [];
  const support: SourceId[] = [];
  for (const f of frameworks) {
    const m = METHODS.find((x) => x.test.test(f));
    if (!m) continue;
    m.sources.forEach((s, i) => (i === 0 ? main : support).push(s));
  }
  return [...new Set([...main, ...support])].slice(0, limit);
}
