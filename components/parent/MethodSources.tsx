"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Sheet } from "@/components/ds";
import { V2Icon } from "@/components/v2";

/** The "13 vedeckých zdrojov" badge: opens the full reference list (the only place full citations live). */
export function ReferencesBadge({ references, label }: { references: string[]; label: string }) {
  const t = useTranslations("ev");
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="v2-m-badge" onClick={() => setOpen(true)}>
        <V2Icon name="plan" size="xs" />
        {label}
        <V2Icon name="chevR" size="xs" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("about.references")} size="full">
        <ol className="v2-m-reflist">
          {references.map((r, i) => (
            <li key={i}>
              <span className="v2-m-reflist__n">{i + 1}</span>
              <span>{r}</span>
            </li>
          ))}
        </ol>
      </Sheet>
    </>
  );
}

/** "Zdroje metodiky" row + sheet with the methodology canon (authors, work, note); the canon is written in Slovak. */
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
      <button type="button" className="v2-link v2-m-srcbtn" onClick={() => setOpen(true)}>
        {label} · {sources.length}
        <V2Icon name="chevR" size="xs" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={label} size="full">
        <ol className="v2-m-reflist" lang={lang}>
          {sources.map((s, i) => (
            <li key={i}>
              <span className="v2-m-reflist__n">{i + 1}</span>
              <span>
                <b>
                  {s.authors}: {s.work}
                </b>
                <span className="v2-cap">{s.note}</span>
              </span>
            </li>
          ))}
        </ol>
      </Sheet>
    </>
  );
}
