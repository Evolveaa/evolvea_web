import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import type { HomeSource, WhyCard, WhyCite, WhyTopic } from "@/lib/home/sources";
import AllSources, { ArrowUR } from "./SourceCards";

/**
 * "Why it works": the research shown as five pictures. First the core, thinking
 * about thinking (guess, try, compare), then the conversation cycle of dialogic
 * reading and three small cards (story grammar, scaffolding, sounds a child can "see"), each with one
 * short line and the works behind it as one wrapping row of author · year links,
 * and the full list of sources below.
 * Copy: evHome res.*; the works: lib/home/sources WHY (verified entries only).
 */

/** A message lookup under evHome (the diagrams only read their own labels). */
type T = (key: string) => string;

/**
 * The conversation cycle, wide (desktop and tablet): four steps on an ellipse,
 * the side labels outside it, so the viewBox leaves them room (measured for SK, EN, DE at 14 px).
 */
function Cycle({ t }: { t: T }) {
  const w = 560;
  const cx = w / 2;
  const cy = 150;
  const rx = 150;
  const ry = 100;
  const top = cy - ry;
  const bottom = cy + ry;
  const right = cx + rx;
  const left = cx - rx;
  return (
    <svg className="hm-cycle hm-cyc-w" viewBox={`0 0 ${w} 300`} width="100%" role="img" aria-label={t("res.cycleLabel")}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="#E6E3DA" strokeWidth="2" />
      <ellipse className="hm-run" cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="#345EAC" strokeWidth="2" opacity=".55" />
      <circle cx={cx} cy={top} r="9" fill="#23407A" />
      <text x={cx} y={top - 20} textAnchor="middle">{t("res.cyc1")}</text>
      <circle cx={right} cy={cy} r="9" fill="#4b8a70" />
      <text x={right + 18} y={cy - 4}>{t("res.cyc2a")}</text>
      <text x={right + 18} y={cy + 16}>{t("res.cyc2b")}</text>
      <circle cx={cx} cy={bottom} r="9" fill="#E9A93A" />
      <text x={cx} y={bottom + 32} textAnchor="middle">{t("res.cyc3")}</text>
      <circle cx={left} cy={cy} r="9" fill="#7b78b6" />
      <text x={left - 18} y={cy - 4} textAnchor="end">{t("res.cyc4a")}</text>
      <text x={left - 18} y={cy + 16} textAnchor="end">{t("res.cyc4b")}</text>
      <circle r="6" fill="#F4C25A" className="hm-mover">
        <animateMotion dur="8s" repeatCount="indefinite" path={`M${cx},${top} A${rx},${ry} 0 1,1 ${cx - 0.1},${top}`} />
      </circle>
    </svg>
  );
}

/** A label on up to two lines: long ones break at the space nearest the middle. */
function twoLines(s: string): string[] {
  if (s.length <= 12 || !s.includes(" ")) return [s];
  const mid = s.length / 2;
  let at = -1;
  for (let i = 0; i < s.length; i++) if (s[i] === " " && (at < 0 || Math.abs(i - mid) < Math.abs(at - mid))) at = i;
  return [s.slice(0, at), s.slice(at + 1)];
}

/**
 * The same cycle for phones: the four steps sit on the diagonals of a wide ellipse and
 * every label is centred above (top two) or below (bottom two) its dot, so nothing has
 * to fit beside the ellipse and the labels stay at about 12 px or more on a 320 px screen.
 */
function CycleNarrow({ t }: { t: T }) {
  const w = 300;
  const cx = 150;
  const cy = 114;
  const rx = 100;
  const ry = 62;
  const k = Math.SQRT1_2;
  const dx = rx * k;
  const dy = ry * k;
  const lh = 19;
  const steps: { x: number; y: number; fill: string; lines: string[]; up: boolean }[] = [
    { x: cx - dx, y: cy - dy, fill: "#23407A", lines: twoLines(t("res.cyc1")), up: true },
    { x: cx + dx, y: cy - dy, fill: "#4b8a70", lines: [t("res.cyc2a"), t("res.cyc2b")], up: true },
    { x: cx + dx, y: cy + dy, fill: "#E9A93A", lines: twoLines(t("res.cyc3")), up: false },
    { x: cx - dx, y: cy + dy, fill: "#7b78b6", lines: [t("res.cyc4a"), t("res.cyc4b")], up: false },
  ];
  const start = { x: cx - dx, y: cy - dy };
  return (
    <svg className="hm-cycle hm-cyc-n" viewBox={`0 0 ${w} 230`} width="100%" role="img" aria-label={t("res.cycleLabel")}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="#E6E3DA" strokeWidth="2" />
      <ellipse className="hm-run" cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke="#345EAC" strokeWidth="2" opacity=".55" />
      {steps.map((s, i) => (
        <g key={i}>
          <circle cx={s.x} cy={s.y} r="9" fill={s.fill} />
          {s.lines.map((line, j) => (
            <text
              key={j}
              x={s.x}
              y={s.up ? s.y - 22 - (s.lines.length - 1 - j) * lh : s.y + 34 + j * lh}
              textAnchor="middle"
            >
              {line}
            </text>
          ))}
        </g>
      ))}
      <circle r="6" fill="#F4C25A" className="hm-mover">
        <animateMotion
          dur="8s"
          repeatCount="indefinite"
          path={`M${start.x},${start.y} A${rx},${ry} 0 1,1 ${start.x - 0.1},${start.y + 0.1}`}
        />
      </circle>
    </svg>
  );
}

function StoryArc({ t }: { t: T }) {
  const xs = [32, 94, 156, 218];
  const fill = ["#23407A", "#345EAC", "#7b9bd0", "#E9A93A"];
  return (
    <svg width="250" height="78" viewBox="0 0 250 78" aria-hidden="true">
      <path d="M32 44H218" stroke="#E6E3DA" strokeWidth="2" />
      <path d="M32 30 Q94 4 156 22 T218 30" fill="none" stroke="#E9A93A" strokeWidth="1.5" strokeDasharray="3 4" />
      {xs.map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="44" r="7" fill={fill[i]} />
          <text x={x} y="70" textAnchor="middle">{t(`res.storyD${i + 1}`)}</text>
        </g>
      ))}
    </svg>
  );
}

function Scaffold({ t }: { t: T }) {
  return (
    <svg width="220" height="104" viewBox="0 0 220 104" aria-hidden="true">
      <circle cx="104" cy="52" r="46" fill="#F4E6C8" opacity=".6" />
      <circle cx="104" cy="52" r="46" fill="none" stroke="#D8D4C9" strokeDasharray="3 4" />
      <circle cx="104" cy="52" r="30" fill="#F4C25A" opacity=".55" />
      <circle cx="104" cy="52" r="15" fill="#23407A" />
      <text x="154" y="18">{t("res.scaffoldD1")}</text>
      <text x="154" y="32">{t("res.scaffoldD1b")}</text>
      <text x="4" y="98">{t("res.scaffoldD2")}</text>
      <path d="M152 27 L131 41" stroke="#8A5A0B" strokeWidth="1.2" />
      <path d="M40 92 L96 60" stroke="#23407A" strokeWidth="1.2" />
    </svg>
  );
}

/** Guess, result, result with a trick: nine words, one dot each (the memory game of the app, cv-22). */
const MEMORY = [
  { key: "metaD1", n: 8 },
  { key: "metaD2", n: 5 },
  { key: "metaD3", n: 8 },
] as const;

function Memory({ t }: { t: T }) {
  return (
    <div className="hm-mem">
      <p className="hm-mem-q">{t("res.metaQ")}</p>
      <dl>
        {MEMORY.map((row, r) => (
          <div key={row.key} className={`hm-mem-r hm-mem-r${r + 1}`}>
            <dt>{t(`res.${row.key}`)}</dt>
            <dd>
              <span className="hm-mem-dots" aria-hidden="true">
                {Array.from({ length: 9 }, (_, i) => (
                  <i key={i} className={i < row.n ? "on" : undefined} />
                ))}
              </span>
              <strong>{row.n}</strong>
            </dd>
          </div>
        ))}
      </dl>
      <p className="hm-mem-n">{t("res.metaNote")}</p>
    </div>
  );
}

const VOWEL = /[aeiouyáäéíóúýô]/i;

/** One token per sound in a row of boxes (Elkonin); vowels in amber. The word follows the page language. */
function Elkonin({ word }: { word: string }) {
  const letters = Array.from(word.toLowerCase());
  const w = letters.length * 52 + 8;
  return (
    <svg width={w} height="64" viewBox={`0 0 ${w} 64`} aria-hidden="true">
      {letters.map((ch, i) => {
        const x = 8 + i * 52;
        const v = VOWEL.test(ch);
        return (
          <g key={i}>
            <rect x={x} y="9" width="44" height="44" rx="9" fill="#fff" stroke="#D8D4C9" strokeWidth="1.5" />
            <circle cx={x + 22} cy="31" r="11" fill={v ? "#E9A93A" : "#23407A"} />
            <text x={x + 22} y="36" textAnchor="middle" className={v ? "hm-tok hm-v" : "hm-tok"}>
              {ch}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The works behind one idea: author · year, each opening the exact work. */
function Cites({ cites, label, newTab }: { cites: WhyCite[]; label: string; newTab: string }) {
  return (
    <ul className="hm-cites" aria-label={label}>
      {cites.map((c) => (
        <li key={c.key}>
          {c.url ? (
            <a href={c.url} target="_blank" rel="noopener noreferrer" aria-label={`${c.label} ${c.year} ${newTab}`}>
              {c.label} <span className="hm-cy">{c.year}</span>
              <ArrowUR size={10} />
            </a>
          ) : (
            <span>
              {c.label} <span className="hm-cy">{c.year}</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

const SMALL: readonly Exclude<WhyTopic, "dialogic" | "meta">[] = ["story", "scaffold", "sounds"];

export default async function WhyItWorks({ why, all }: { why: WhyCard[]; all: HomeSource[] }) {
  const t = await getTranslations("evHome");
  const tt: T = (key) => t(key);
  const newTab = t("res.newTab");
  const srcLabel = t("res.sourcesLabel");
  const cites = (topic: WhyTopic) => why.find((w) => w.topic === topic)?.cites ?? [];
  const art: Record<(typeof SMALL)[number], ReactNode> = {
    story: <StoryArc t={tt} />,
    scaffold: <Scaffold t={tt} />,
    sounds: <Elkonin word={t("res.soundsWord")} />,
  };
  return (
    <section id="vyskum" className="hm-sec hm-wrap" aria-labelledby="vyskum-h">
      <p className="hm-k" data-r="0">{t("res.kicker")}</p>
      <h2 className="hm-h2" id="vyskum-h" data-r="1">{t("res.h2")}</h2>
      <div className="hm-why">
        <article className="hm-pl hm-feat hm-core" data-r="0">
          <div className="hm-feat-txt">
            <p className="hm-pl-k">{t("res.metaK")}</p>
            <h3>{t("res.metaT")}</h3>
            <p>{t("res.metaB")}</p>
            <Cites cites={cites("meta")} label={srcLabel} newTab={newTab} />
          </div>
          <Memory t={tt} />
        </article>
        <article className="hm-pl hm-feat" data-r="0">
          <div className="hm-feat-txt">
            <p className="hm-pl-k">{t("res.dialogicK")}</p>
            <h3>{t("res.dialogicT")}</h3>
            <p>{t("res.dialogicB")}</p>
            <Cites cites={cites("dialogic")} label={srcLabel} newTab={newTab} />
          </div>
          <div className="hm-feat-viz">
            <Cycle t={tt} />
            <CycleNarrow t={tt} />
          </div>
        </article>
        {SMALL.map((topic, i) => (
          <article className="hm-pl" key={topic} data-r={i}>
            <div className="hm-viz">{art[topic]}</div>
            <h3>{t(`res.${topic}T`)}</h3>
            <p>{t(`res.${topic}B`)}</p>
            <Cites cites={cites(topic)} label={srcLabel} newTab={newTab} />
          </article>
        ))}
      </div>
      <AllSources all={all} />
    </section>
  );
}
