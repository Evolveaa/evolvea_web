"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { InitialsAvatar, SectionLabel } from "@/components/v2";

/** Longer than this and the quote is clamped to two lines with "Zobraziť viac". */
const LONG = 110;

/**
 * The therapist's note on the plan page, as a quote (Fraunces, „…“): who wrote it, then at most two lines until
 * the parent opens the rest. Only exists when the child is linked to a therapist.
 */
export function PlanNote({ name, label, note }: { name?: string; label: string; note: string }) {
  const t = useTranslations("evV2.plan");
  const [open, setOpen] = useState(false);
  const id = useId();
  const long = note.length > LONG;
  return (
    <section className="v2-card v2p-note" aria-label={label}>
      <div className="v2p-note__head">
        <InitialsAvatar name={name ?? "L"} />
        <div>
          <SectionLabel plain>{label}</SectionLabel>
          {name && <p className="v2-cap">{name}</p>}
        </div>
      </div>
      <blockquote id={id} className={["v2-read", "v2p-quote", long && !open && "v2p-quote--clamp"].filter(Boolean).join(" ")}>
        {note}
      </blockquote>
      {long && (
        <button type="button" className="v2p-more" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
          {open ? t("lessNote") : t("moreNote")}
        </button>
      )}
    </section>
  );
}
