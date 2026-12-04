"use client";

import { useActionState, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Button, FieldError, IconButton, RadioCards, SelectField, TextArea, TextField } from "@/components/ds";
import { saveExerciseAction, type ExerciseFormState } from "@/lib/therapist/actions";
import {
  DOMAINS,
  type ExerciseContent,
  type ExerciseDomain,
  type ExerciseRow,
  tryParseExerciseContent,
} from "@/lib/exercises/types";

// "raw" = a type the form cannot edit item-by-item (duplicated built-ins);
// the original content is preserved verbatim and only metadata is editable.
type BuilderType = "choice" | "speech_items" | "guided_steps" | "raw";

interface ChoiceDraft {
  prompt: string;
  hint: string;
  options: { label: string; emoji: string; correct: boolean }[];
}
interface SpeechDraft {
  text: string;
  emoji: string;
  ask: string;
  tip: string;
}
interface StepDraft {
  title: string;
  body: string;
  tip: string;
  choices: string;
  fields: { label: string; placeholder: string }[];
}

const EMPTY_CHOICE = (): ChoiceDraft => ({
  prompt: "",
  hint: "",
  options: [
    { label: "", emoji: "", correct: true },
    { label: "", emoji: "", correct: false },
    { label: "", emoji: "", correct: false },
  ],
});
const EMPTY_SPEECH = (): SpeechDraft => ({ text: "", emoji: "", ask: "", tip: "" });
const EMPTY_STEP = (): StepDraft => ({ title: "", body: "", tip: "", choices: "", fields: [] });

function draftsFromContent(content: ExerciseContent | null): {
  type: BuilderType;
  choice: ChoiceDraft[];
  speech: SpeechDraft[];
  steps: StepDraft[];
  intro: string;
} {
  const base = {
    // speech is the primary mode: new exercises default to spoken items
    type: "speech_items" as BuilderType,
    choice: [EMPTY_CHOICE()],
    speech: [EMPTY_SPEECH()],
    steps: [EMPTY_STEP()],
    intro: "",
  };
  if (!content) return base;
  if (content.type === "choice")
    return {
      ...base,
      type: "choice",
      intro: content.intro ?? "",
      choice: content.items.map((i) => ({
        prompt: i.prompt,
        hint: i.hint ?? "",
        options: i.options.map((o) => ({
          label: o.label,
          emoji: o.emoji ?? "",
          correct: o.correct === true,
        })),
      })),
    };
  if (content.type === "speech_items")
    return {
      ...base,
      type: "speech_items",
      intro: content.intro ?? "",
      speech: content.items.map((i) => ({ text: i.text, emoji: i.emoji ?? "", ask: i.ask ?? "", tip: i.tip ?? "" })),
    };
  if (content.type === "guided_steps")
    return {
      ...base,
      type: "guided_steps",
      intro: content.intro ?? "",
      steps: content.steps.map((s) => ({
        title: s.title,
        body: s.body,
        tip: s.tip ?? "",
        choices: (s.choices ?? []).join(", "),
        fields: (s.fields ?? []).map((f) => ({ label: f.label, placeholder: f.placeholder ?? "" })),
      })),
    };
  // any other (interactive) type: keep the content untouched, edit metadata only
  return { ...base, type: "raw" };
}

/** Form-based authoring for the three most useful task types. */
export default function ExerciseForm({ exercise }: { exercise?: ExerciseRow }) {
  const t = useTranslations("therapist.exerciseForm");
  const td = useTranslations("domains");

  const initial = useMemo(
    () => draftsFromContent(exercise ? tryParseExerciseContent(exercise.content) : null),
    [exercise],
  );

  const [type, setType] = useState<BuilderType>(initial.type);
  const [intro, setIntro] = useState(initial.intro);
  const [choice, setChoice] = useState<ChoiceDraft[]>(initial.choice);
  const [speech, setSpeech] = useState<SpeechDraft[]>(initial.speech);
  const [steps, setSteps] = useState<StepDraft[]>(initial.steps);
  const [state, action, pending] = useActionState<ExerciseFormState, FormData>(
    saveExerciseAction,
    null,
  );

  const content = useMemo(() => {
    // raw mode passes the original jsonb through unchanged
    if (type === "raw") return exercise?.content ?? {};
    const introVal = intro.trim() || undefined;
    if (type === "choice")
      return {
        type,
        intro: introVal,
        items: choice.map((i) => ({
          prompt: i.prompt.trim(),
          hint: i.hint.trim() || undefined,
          options: i.options
            .filter((o) => o.label.trim() !== "")
            .map((o) => ({
              label: o.label.trim(),
              emoji: o.emoji.trim() || undefined,
              correct: o.correct || undefined,
            })),
        })),
      };
    if (type === "speech_items")
      return {
        type,
        intro: introVal,
        items: speech.map((i) => ({
          text: i.text.trim(),
          emoji: i.emoji.trim() || undefined,
          ask: i.ask.trim() || undefined,
          tip: i.tip.trim() || undefined,
        })),
      };
    return {
      type,
      intro: introVal,
      steps: steps.map((s) => ({
        title: s.title.trim(),
        body: s.body.trim(),
        tip: s.tip.trim() || undefined,
        choices: s.choices
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean),
        fields: s.fields
          .filter((f) => f.label.trim() !== "")
          .map((f) => ({ label: f.label.trim(), placeholder: f.placeholder.trim() || undefined })),
      })),
    };
  }, [type, intro, choice, speech, steps, exercise]);

  const setChoiceAt = (i: number, patch: Partial<ChoiceDraft>) =>
    setChoice((prev) => prev.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const setOption = (i: number, k: number, patch: Partial<ChoiceDraft["options"][number]>) =>
    setChoice((prev) =>
      prev.map((p, j) => (j === i ? { ...p, options: p.options.map((oo, kk) => (kk === k ? { ...oo, ...patch } : oo)) } : p)),
    );
  const setSpeechAt = (i: number, patch: Partial<SpeechDraft>) =>
    setSpeech((prev) => prev.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const setStepAt = (i: number, patch: Partial<StepDraft>) =>
    setSteps((prev) => prev.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const setField = (i: number, k: number, patch: Partial<StepDraft["fields"][number]>) =>
    setSteps((prev) =>
      prev.map((p, j) => (j === i ? { ...p, fields: p.fields.map((ff, kk) => (kk === k ? { ...ff, ...patch } : ff)) } : p)),
    );

  return (
    <form action={action} className="tp-exform">
      {exercise && <input type="hidden" name="exercise_id" value={exercise.id} />}
      <input type="hidden" name="content" value={JSON.stringify(content)} />

      {state?.error && (
        <FieldError>
          {state.error === "content" ? t("contentError") : t(`errors.${state.error}`)}
          {state.error === "content" && state.contentError && (
            <>
              <br />
              <code className="tp-code-inline">{state.contentError}</code>
            </>
          )}
        </FieldError>
      )}

      <section className="group tp-form-card" aria-labelledby="ex-meta">
        <h2 id="ex-meta" className="t-headline">
          {t("metaSection")}
        </h2>

        <TextField label={t("title")} id="ex-title" name="title" defaultValue={exercise?.title ?? ""} maxLength={200} required />

        <div className="tp-form-grid">
          <SelectField label={t("domain")} id="ex-domain" name="domain" defaultValue={exercise?.domain ?? "articulation"}>
            {DOMAINS.map((d: ExerciseDomain) => (
              <option key={d} value={d}>
                {td(d)}
              </option>
            ))}
          </SelectField>
          <SelectField label={t("difficulty")} id="ex-difficulty" name="difficulty" defaultValue={exercise?.difficulty ?? 1}>
            <option value={1}>1 · {t("d1")}</option>
            <option value={2}>2 · {t("d2")}</option>
            <option value={3}>3 · {t("d3")}</option>
          </SelectField>
          <TextField label={t("ageMin")} id="ex-agemin" name="age_min" type="number" min={3} max={15} defaultValue={exercise?.age_min ?? 5} />
          <TextField label={t("ageMax")} id="ex-agemax" name="age_max" type="number" min={3} max={15} defaultValue={exercise?.age_max ?? 10} />
          <TextField
            label={t("duration")}
            id="ex-duration"
            name="duration_minutes"
            type="number"
            min={1}
            max={60}
            defaultValue={exercise?.duration_minutes ?? 5}
          />
        </div>

        <TextArea
          label={t("summary")}
          id="ex-summary"
          name="summary"
          rows={2}
          maxLength={600}
          defaultValue={exercise?.summary ?? ""}
          required
          hint={t("summaryHint")}
        />
        <TextArea
          label={t("parentGuide")}
          id="ex-guide"
          name="parent_guide"
          rows={3}
          maxLength={2000}
          defaultValue={exercise?.parent_guide ?? ""}
          hint={t("parentGuideHint")}
        />
        {type !== "raw" && (
          <TextField label={t("intro")} id="ex-intro" value={intro} maxLength={300} onChange={(e) => setIntro(e.target.value)} hint={t("introHint")} />
        )}
      </section>

      <section className="group tp-form-card" aria-labelledby="ex-content">
        <h2 id="ex-content" className="t-headline">
          {t("contentSection")}
        </h2>

        {!exercise && (
          <RadioCards
            name="builder-type"
            legend={t("typeLabel")}
            value={type === "raw" ? undefined : type}
            onChange={(v) => setType(v)}
            options={(["speech_items", "choice", "guided_steps"] as const).map((tt) => ({
              value: tt,
              label: t(`types.${tt}.name`),
              hint: t(`types.${tt}.hint`),
            }))}
          />
        )}

        {type === "raw" && <p className="t-callout t-soft">{t("rawNote")}</p>}

        {/* -------- choice editor -------- */}
        {type === "choice" &&
          choice.map((item, i) => (
            <fieldset key={i} className="tp-item">
              <legend className="tp-item__legend">{t("itemN", { n: i + 1 })}</legend>
              <TextField
                label={t("choicePrompt")}
                id={`choice-${i}-prompt`}
                value={item.prompt}
                maxLength={300}
                required
                onChange={(e) => setChoiceAt(i, { prompt: e.target.value })}
              />
              {item.options.map((o, k) => (
                <div key={k} className="tp-option">
                  <TextField
                    label={t("optionEmoji")}
                    hideLabel
                    size="sm"
                    className="tp-option__emoji"
                    placeholder={t("optionEmoji")}
                    value={o.emoji}
                    maxLength={4}
                    onChange={(e) => setOption(i, k, { emoji: e.target.value })}
                  />
                  <TextField
                    label={t("optionLabel")}
                    hideLabel
                    size="sm"
                    placeholder={t("optionLabel")}
                    value={o.label}
                    maxLength={60}
                    required={o.correct || k < 2}
                    onChange={(e) => setOption(i, k, { label: e.target.value })}
                  />
                  <label className="tp-radio">
                    <input
                      type="radio"
                      name={`correct-${i}`}
                      checked={o.correct}
                      onChange={() =>
                        setChoice((prev) =>
                          prev.map((p, j) => (j === i ? { ...p, options: p.options.map((oo, kk) => ({ ...oo, correct: kk === k })) } : p)),
                        )
                      }
                    />
                    <span>{t("correct")}</span>
                  </label>
                </div>
              ))}
              <TextField
                label={t("hintPlaceholder")}
                hideLabel
                size="sm"
                placeholder={t("hintPlaceholder")}
                value={item.hint}
                maxLength={300}
                onChange={(e) => setChoiceAt(i, { hint: e.target.value })}
              />
              <div className="tp-actions">
                {item.options.length < 4 && (
                  <Button
                    variant="secondary"
                    size="xs"
                    icon="plus"
                    block={false}
                    onClick={() =>
                      setChoiceAt(i, { options: [...item.options, { label: "", emoji: "", correct: false }] })
                    }
                  >
                    {t("addOption")}
                  </Button>
                )}
                {choice.length > 1 && (
                  <Button variant="secondary" size="xs" block={false} onClick={() => setChoice((prev) => prev.filter((_, j) => j !== i))}>
                    {t("removeItem")}
                  </Button>
                )}
              </div>
            </fieldset>
          ))}
        {type === "choice" && (
          <Button variant="secondary" size="compact" icon="plus" block={false} onClick={() => setChoice((prev) => [...prev, EMPTY_CHOICE()])}>
            {t("addItem")}
          </Button>
        )}

        {/* -------- speech editor -------- */}
        {type === "speech_items" &&
          speech.map((item, i) => (
            <fieldset key={i} className="tp-item">
              <legend className="tp-item__legend">{t("itemN", { n: i + 1 })}</legend>
              <TextField label={t("speechAsk")} value={item.ask} maxLength={300} onChange={(e) => setSpeechAt(i, { ask: e.target.value })} />
              <div className="tp-option">
                <TextField
                  label={t("optionEmoji")}
                  hideLabel
                  size="sm"
                  className="tp-option__emoji"
                  placeholder={t("optionEmoji")}
                  value={item.emoji}
                  maxLength={4}
                  onChange={(e) => setSpeechAt(i, { emoji: e.target.value })}
                />
                <TextField
                  label={t("speechText")}
                  hideLabel
                  size="sm"
                  placeholder={t("speechText")}
                  value={item.text}
                  maxLength={300}
                  required
                  onChange={(e) => setSpeechAt(i, { text: e.target.value })}
                />
              </div>
              <TextField label={t("speechTip")} value={item.tip} maxLength={300} onChange={(e) => setSpeechAt(i, { tip: e.target.value })} />
              {speech.length > 1 && (
                <div className="tp-actions">
                  <Button variant="secondary" size="xs" block={false} onClick={() => setSpeech((prev) => prev.filter((_, j) => j !== i))}>
                    {t("removeItem")}
                  </Button>
                </div>
              )}
            </fieldset>
          ))}
        {type === "speech_items" && (
          <Button variant="secondary" size="compact" icon="plus" block={false} onClick={() => setSpeech((prev) => [...prev, EMPTY_SPEECH()])}>
            {t("addItem")}
          </Button>
        )}

        {/* -------- guided editor -------- */}
        {type === "guided_steps" &&
          steps.map((step, i) => (
            <fieldset key={i} className="tp-item">
              <legend className="tp-item__legend">{t("stepN", { n: i + 1 })}</legend>
              <TextField
                label={t("stepTitle")}
                id={`step-${i}-title`}
                value={step.title}
                maxLength={120}
                required
                onChange={(e) => setStepAt(i, { title: e.target.value })}
              />
              <TextArea
                label={t("stepBody")}
                id={`step-${i}-body`}
                rows={3}
                maxLength={1200}
                required
                value={step.body}
                onChange={(e) => setStepAt(i, { body: e.target.value })}
              />
              <TextField
                label={t("stepChoices")}
                id={`step-${i}-choices`}
                placeholder={t("stepChoicesPlaceholder")}
                value={step.choices}
                maxLength={300}
                onChange={(e) => setStepAt(i, { choices: e.target.value })}
              />
              {step.fields.map((f, k) => (
                <div key={k} className="tp-option">
                  <TextField
                    label={t("fieldLabel")}
                    hideLabel
                    size="sm"
                    placeholder={t("fieldLabel")}
                    value={f.label}
                    maxLength={200}
                    onChange={(e) => setField(i, k, { label: e.target.value })}
                  />
                  <TextField
                    label={t("fieldPlaceholder")}
                    hideLabel
                    size="sm"
                    placeholder={t("fieldPlaceholder")}
                    value={f.placeholder}
                    maxLength={200}
                    onChange={(e) => setField(i, k, { placeholder: e.target.value })}
                  />
                  <IconButton
                    icon="close"
                    label={t("removeItem")}
                    iconSize={20}
                    onClick={() => setStepAt(i, { fields: step.fields.filter((_, kk) => kk !== k) })}
                  />
                </div>
              ))}
              <TextField
                label={t("stepTip")}
                id={`step-${i}-tip`}
                value={step.tip}
                maxLength={300}
                onChange={(e) => setStepAt(i, { tip: e.target.value })}
              />
              <div className="tp-actions">
                <Button
                  variant="secondary"
                  size="xs"
                  icon="plus"
                  block={false}
                  onClick={() => setStepAt(i, { fields: [...step.fields, { label: "", placeholder: "" }] })}
                >
                  {t("addField")}
                </Button>
                {steps.length > 1 && (
                  <Button variant="secondary" size="xs" block={false} onClick={() => setSteps((prev) => prev.filter((_, j) => j !== i))}>
                    {t("removeStep")}
                  </Button>
                )}
              </div>
            </fieldset>
          ))}
        {type === "guided_steps" && (
          <Button variant="secondary" size="compact" icon="plus" block={false} onClick={() => setSteps((prev) => [...prev, EMPTY_STEP()])}>
            {t("addStep")}
          </Button>
        )}
      </section>

      <Button type="submit" size="compact" block={false} busy={pending}>
        {pending ? t("saving") : exercise ? t("saveChanges") : t("createExercise")}
      </Button>
    </form>
  );
}
