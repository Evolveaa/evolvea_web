"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Disclosure, Group, SettingsRow, Sheet } from "@/components/ds";

/**
 * O metóde → "Výskum, na ktorom cvičenia stoja" (DS §8.6 point 3): five pillar
 * disclosures (the first open), each ending in "Zdroje: 1, 2, 3"; a number
 * opens the reference sheet scrolled to that reference. Then a one-row group
 * "Zdroje" with the count.
 */
export function ResearchPillars({
  pillars,
  references,
  lang,
}: {
  pillars: { title: string; body: string; refs: number[] }[];
  references: string[];
  lang?: string;
}) {
  const t = useTranslations("ev");
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<number | null>(null);

  useEffect(() => {
    if (!open || target == null) return;
    const id = window.setTimeout(() => document.getElementById(`about-ref-${target}`)?.scrollIntoView({ block: "center" }), 300);
    return () => window.clearTimeout(id);
  }, [open, target]);

  const show = (n: number | null) => {
    setTarget(n);
    setOpen(true);
  };

  return (
    <>
      <Group list labelledBy="about-research">
        {pillars.map((p, i) => (
          <Disclosure key={p.title} title={<span lang={lang}>{p.title}</span>} defaultOpen={i === 0}>
            <p lang={lang}>{p.body}</p>
            {p.refs.length > 0 && (
              <p className="t-foot about-refs">
                <span>{t("about.refsClose")}:</span>
                {p.refs.map((n) => (
                  <button key={n} type="button" className="about-ref" aria-label={t("about.refsOpen", { n })} onClick={() => show(n)}>
                    {n}
                  </button>
                ))}
              </p>
            )}
          </Disclosure>
        ))}
      </Group>
      <Group list className="about-refsrow">
        <SettingsRow label={t("about.references")} value={references.length} onClick={() => show(null)} />
      </Group>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("about.references")} size="full">
        <ol className="about-reflist t-foot">
          {references.map((r, i) => (
            <li key={i} id={`about-ref-${i + 1}`} className={target === i + 1 ? "is-target" : undefined}>
              <span className="ds-num about-reflist__n">{i + 1}</span>
              <span>{r}</span>
            </li>
          ))}
        </ol>
      </Sheet>
    </>
  );
}

/** "Zdroje metodiky" row + sheet with the methodology canon (authors — work, note). */
export function MethodologySources({
  label,
  sources,
  lang,
}: {
  label: string;
  sources: { authors: string; work: string; note: string }[];
  lang?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Group list className="about-refsrow">
        <SettingsRow label={label} value={sources.length} onClick={() => setOpen(true)} />
      </Group>
      <Sheet open={open} onClose={() => setOpen(false)} title={label} size="full">
        <ol className="about-reflist about-reflist--sources" lang={lang}>
          {sources.map((s, i) => (
            <li key={i}>
              <span className="ds-num about-reflist__n t-foot">{i + 1}</span>
              <span>
                <span className="about-source__work">
                  {s.authors}: {s.work}
                </span>
                <span className="t-foot t-soft about-source__note">{s.note}</span>
              </span>
            </li>
          ))}
        </ol>
      </Sheet>
    </>
  );
}
