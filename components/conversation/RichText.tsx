import type { ReactNode } from "react";
import { parseRich, splitLabel } from "./text";

/** "Slová: pes, zajac" → <b>Slová:</b> pes, zajac (parent instructions only) */
function withLabel(line: string, labels: boolean): ReactNode {
  if (!labels) return line;
  const parts = splitLabel(line);
  if (!parts) return line;
  return (
    <>
      <b className="cvp-rich__label">{parts[0]}:</b> {parts[1]}
    </>
  );
}

/**
 * Renders plain content text (setup, story, parent instructions, picture
 * descriptions). Line breaks inside a paragraph are kept (one line each),
 * lists become real <ul>/<ol>, upper-case lines and short "Label:" lines become
 * subheads. `labels` bolds short "Label:" prefixes (parent instructions).
 * Server-compatible (no hooks).
 */
export function RichText({
  text,
  className,
  labels = false,
  lang,
}: {
  text: string;
  className?: string;
  labels?: boolean;
  /** content language when it differs from the UI language */
  lang?: string;
}) {
  const blocks = parseRich(text);
  return (
    <div className={["cvp-rich", className].filter(Boolean).join(" ")} lang={lang}>
      {blocks.map((b, i) => {
        switch (b.kind) {
          case "h":
            return (
              <p key={i} className="cvp-rich__h">
                {b.text}
              </p>
            );
          case "ul":
          case "ol": {
            const L = b.kind;
            return (
              <L key={i} className={`cvp-rich__list cvp-rich__list--${b.kind}`}>
                {b.items.map((it, j) => (
                  <li key={j}>{withLabel(it, labels)}</li>
                ))}
              </L>
            );
          }
          default:
            return (
              <p key={i}>
                {b.lines.map((l, j) => (
                  <span key={j} className="cvp-rich__line">
                    {withLabel(l, labels)}
                  </span>
                ))}
              </p>
            );
        }
      })}
    </div>
  );
}
