"use client";

import { useActionState, useMemo, useState, useTransition } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button, DayHeader, FieldError, SectionHeader, Tag, TextArea, TextField } from "@/components/ds";
import TwoStepButton from "@/components/app/TwoStepButton";
import { addNoteAction, deleteNoteAction, type ClinicalFormState } from "@/lib/therapist/clinical-actions";
import type { TherapistNoteRow } from "@/lib/data/clinical";

/**
 * Private clinical notes (DESIGN-WEB §5.5 aside): tag "Súkromné", the latest
 * notes grouped by day and a composer opened by "Nová poznámka" (open from the
 * start while there are no notes).
 */
export default function NotesPanel({
  childId,
  notes,
  sinceLastNote = null,
}: {
  childId: string;
  notes: TherapistNoteRow[];
  /** Home-practice summary since the newest note — computed by the page. */
  sinceLastNote?: { sessions: number; avgPct: number | null; days: number } | null;
}) {
  const t = useTranslations("therapist.notes");
  const tt = useTranslations("evTherapist.notes");
  const format = useFormatter();

  const [formKey, setFormKey] = useState(0);
  const [composerOpen, setComposerOpen] = useState(notes.length === 0);
  const [rowError, setRowError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [, startTransition] = useTransition();

  const [state, action, pending] = useActionState<ClinicalFormState, FormData>(addNoteAction, null);

  // successful save → reset the uncontrolled composer for the next note
  // (render-time adjustment instead of an effect, per React guidance)
  const [seenState, setSeenState] = useState<ClinicalFormState>(null);
  if (state !== seenState) {
    setSeenState(state);
    if (state?.ok) {
      setFormKey((k) => k + 1);
      setComposerOpen(false);
    }
  }

  // reverse-chron, grouped by the clinical date (noted_on)
  const groups = useMemo(() => {
    const sorted = [...notes].sort((a, b) =>
      a.noted_on === b.noted_on ? (a.created_at < b.created_at ? 1 : -1) : a.noted_on < b.noted_on ? 1 : -1,
    );
    const out: { day: string; notes: TherapistNoteRow[] }[] = [];
    for (const note of sorted) {
      const last = out[out.length - 1];
      if (last && last.day === note.noted_on) last.notes.push(note);
      else out.push({ day: note.noted_on, notes: [note] });
    }
    return out;
  }, [notes]);

  const contextLine =
    sinceLastNote === null
      ? null
      : sinceLastNote.avgPct !== null
        ? t("sinceLast", { sessions: sinceLastNote.sessions, pct: sinceLastNote.avgPct, days: sinceLastNote.days })
        : t("sinceLastNoPct", { sessions: sinceLastNote.sessions, days: sinceLastNote.days });

  // The day in the app timezone — a UTC server would pre-fill another date than
  // the therapist's browser around midnight and cause a hydration mismatch.
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Bratislava" });

  function remove(noteId: string) {
    setRowError(false);
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("note_id", noteId);
        const res = await deleteNoteAction(fd);
        if (res?.error) setRowError(true);
      } catch {
        setRowError(true);
      }
    });
  }

  return (
    <section aria-labelledby="notes-h">
      <SectionHeader
        id="notes-h"
        title={t("title")}
        aside={
          <Tag icon="lock">
            <span title={t("privateHint")}>{tt("private")}</span>
          </Tag>
        }
      />
      <p className="tp-notes__hint t-foot t-soft">{t("privateHint")}</p>

      {contextLine && (
        <div className="tp-notes__context">
          <p className="t-foot t-soft">{contextLine}</p>
          <button
            type="button"
            className="tp-textbtn"
            aria-live="polite"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(contextLine);
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              } catch {
                /* clipboard unavailable */
              }
            }}
          >
            {copied ? tt("copied") : t("copy")}
          </button>
        </div>
      )}

      {rowError && <FieldError>{t("errors.unknown")}</FieldError>}

      {groups.length > 0 && (
        <div className="tp-notes">
          {groups.map((group) => (
            <div key={group.day}>
              <DayHeader as="h3">
                {format.dateTime(new Date(`${group.day}T00:00:00`), { weekday: "short", day: "numeric", month: "long", year: "numeric" })}
              </DayHeader>
              <ul className="group group--dividers">
                {group.notes.map((note) => (
                  <li key={note.id} className="tp-note">
                    <p className="tp-note__body">{note.body}</p>
                    <div className="tp-textbtns">
                      <TwoStepButton className="tp-textbtn" label={t("delete")} confirmLabel={t("confirmDelete")} onConfirm={() => remove(note.id)} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {notes.length === 0 && (
        <div className="note">
          <p className="t-row">{t("empty.title")}</p>
          <p className="t-callout t-soft">{t("empty.lead")}</p>
        </div>
      )}

      {composerOpen ? (
        <form key={formKey} action={action} className="group tp-form-card tp-form-card--raised">
          <input type="hidden" name="child_id" value={childId} />
          {state?.error && <FieldError>{t(`errors.${state.error}`)}</FieldError>}
          <TextArea
            label={t("composer.label")}
            name="body"
            rows={4}
            maxLength={8000}
            required
            placeholder={t("composer.placeholder")}
          />
          <TextField label={t("composer.date")} name="noted_on" type="date" defaultValue={today} max={today} />
          <Button type="submit" variant="secondary" size="compact" block busy={pending}>
            {pending ? t("composer.saving") : t("composer.submit")}
          </Button>
        </form>
      ) : (
        <p className="tp-more tp-more--start">
          <button type="button" className="tp-link" onClick={() => setComposerOpen(true)}>
            {tt("newNote")}
          </button>
        </p>
      )}
    </section>
  );
}
