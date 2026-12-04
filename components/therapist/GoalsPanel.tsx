"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Button, Disclosure, FieldError, Group, SectionHeader, SelectField, TextField } from "@/components/ds";
import TwoStepButton from "@/components/app/TwoStepButton";
import { DOMAINS, type ExerciseDomain } from "@/lib/exercises/types";
import { createGoalAction, deleteGoalAction, setGoalStatusAction, type ClinicalFormState } from "@/lib/therapist/clinical-actions";
import type { GoalRow } from "@/lib/data/clinical";

const TARGET_OPTIONS = [60, 70, 80, 90];
const SUGGESTION_KEYS = ["s1", "s2"] as const;

/**
 * Therapy goals (DESIGN-WEB §5.5 aside): a group of goals, each with its title,
 * a `foot` meta line ("74 % → cieľ 80 % · do 31. 1.") and a 6px meter with a
 * 2 × 12 tick at the target. Numbers are plain text; no colour for results.
 */
export default function GoalsPanel({
  childId,
  goals,
  domainPct,
}: {
  childId: string;
  goals: GoalRow[];
  /** Current 14-day mean success % per domain — computed by the page. */
  domainPct: Partial<Record<ExerciseDomain, number>>;
}) {
  const t = useTranslations("therapist.goals");
  const td = useTranslations("domains");
  const format = useFormatter();

  const [open, setOpen] = useState(false);
  const [domain, setDomain] = useState<ExerciseDomain>("phonemic_awareness");
  const [title, setTitle] = useState("");
  const [formKey, setFormKey] = useState(0);
  const [rowError, setRowError] = useState(false);
  const [, startTransition] = useTransition();

  const [state, action, pending] = useActionState<ClinicalFormState, FormData>(createGoalAction, null);

  // successful create → collapse and reset the form for the next goal
  // (render-time adjustment instead of an effect, per React guidance)
  const [seenState, setSeenState] = useState<ClinicalFormState>(null);
  if (state !== seenState) {
    setSeenState(state);
    if (state?.ok) {
      setOpen(false);
      setTitle("");
      setFormKey((k) => k + 1);
    }
  }

  const active = goals.filter((g) => g.status === "active");
  const done = goals.filter((g) => g.status !== "active");

  function runRowAction(build: (fd: FormData) => void, act: typeof deleteGoalAction) {
    setRowError(false);
    startTransition(async () => {
      try {
        const fd = new FormData();
        build(fd);
        const res = await act(fd);
        if (res?.error) setRowError(true);
      } catch {
        setRowError(true);
      }
    });
  }

  function setStatus(goalId: string, status: "active" | "achieved" | "archived") {
    runRowAction((fd) => {
      fd.set("goal_id", goalId);
      fd.set("status", status);
    }, setGoalStatusAction);
  }

  function remove(goalId: string) {
    runRowAction((fd) => fd.set("goal_id", goalId), deleteGoalAction);
  }

  function goalMeta(goal: GoalRow): string {
    const current = domainPct[goal.domain];
    const parts: string[] = [td(goal.domain)];
    if (current !== undefined && goal.target_pct !== null) parts.push(t("metaProgress", { current, target: goal.target_pct }));
    else if (current !== undefined) parts.push(t("metaCurrent", { current }));
    else parts.push(t("metaNoData"));
    if (goal.baseline_pct !== null) parts.push(t("metaBaseline", { baseline: goal.baseline_pct }));
    if (goal.target_date)
      parts.push(
        t("metaDate", {
          date: format.dateTime(new Date(`${goal.target_date}T00:00:00`), { day: "numeric", month: "numeric" }),
        }),
      );
    return parts.join(" · ");
  }

  /** 6px meter: current mean success (0–100 %) with a 2 × 12 tick at the target. */
  function meter(goal: GoalRow) {
    const current = domainPct[goal.domain];
    const cur = current === undefined ? 0 : Math.max(0, Math.min(100, current));
    const tick = goal.target_pct === null ? null : Math.max(0, Math.min(100, goal.target_pct));
    return (
      <span className="tp-goal-meter" aria-hidden="true">
        <span className="tp-goal-meter__fill" style={{ width: `${cur}%` }} />
        {tick !== null && <span className="tp-goal-meter__tick" style={{ left: `${tick}%` }} />}
      </span>
    );
  }

  return (
    <section aria-labelledby="goals-h">
      <SectionHeader
        id="goals-h"
        title={t("title")}
        aside={
          <button type="button" className="tp-link" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? t("cancel") : t("add")}
          </button>
        }
      />

      {rowError && <FieldError>{t("errors.unknown")}</FieldError>}

      {open && (
        <form key={formKey} action={action} className="group tp-form-card tp-form-card--raised">
          <input type="hidden" name="child_id" value={childId} />
          {state?.error && <FieldError>{t(`errors.${state.error}`)}</FieldError>}

          <SelectField label={t("form.domain")} name="domain" value={domain} onChange={(e) => setDomain(e.target.value as ExerciseDomain)}>
            {DOMAINS.map((d) => (
              <option key={d} value={d}>
                {td(d)}
              </option>
            ))}
          </SelectField>

          <div>
            <TextField
              label={t("form.title")}
              name="title"
              maxLength={300}
              required
              value={title}
              placeholder={t("form.titlePlaceholder")}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="tp-suggest">
              {SUGGESTION_KEYS.map((k) => {
                const text = t(`suggestions.${domain}.${k}`);
                return (
                  <button key={k} type="button" className="ds-chip tp-suggest__chip" aria-pressed={title === text} onClick={() => setTitle(text)}>
                    {text}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="tp-form-row">
            <SelectField label={t("form.target")} name="target_pct" defaultValue="80">
              <option value="">{t("form.targetNone")}</option>
              {TARGET_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n} %
                </option>
              ))}
            </SelectField>
            <TextField label={t("form.targetDate")} name="target_date" type="date" optional />
          </div>
          <TextField
            label={t("form.baseline")}
            name="baseline_pct"
            type="number"
            min={0}
            max={100}
            inputMode="numeric"
            placeholder="%"
            optional
          />

          <Button type="submit" size="compact" block busy={pending}>
            {pending ? t("form.saving") : t("form.submit")}
          </Button>
        </form>
      )}

      {goals.length === 0 && !open ? (
        <div className="note">
          <p className="t-row">{t("empty.title")}</p>
          <p className="t-callout t-soft">{t("empty.lead")}</p>
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <ul className="group group--dividers tp-goals">
              {active.map((goal) => (
                <li key={goal.id} className="tp-goal">
                  <p className="tp-goal__title">{goal.title}</p>
                  <p className="tp-goal__meta">{goalMeta(goal)}</p>
                  {meter(goal)}
                  <div className="tp-textbtns">
                    <button type="button" className="tp-textbtn" onClick={() => setStatus(goal.id, "achieved")}>
                      {t("achieve")}
                    </button>
                    <button type="button" className="tp-textbtn" onClick={() => setStatus(goal.id, "archived")}>
                      {t("archive")}
                    </button>
                    <TwoStepButton className="tp-textbtn" label={t("delete")} confirmLabel={t("confirmDelete")} onConfirm={() => remove(goal.id)} />
                  </div>
                </li>
              ))}
            </ul>
          )}

          {active.length === 0 && goals.length > 0 && <p className="t-callout t-soft tp-goals__none">{t("noActive")}</p>}

          {done.length > 0 && (
            <Group className="tp-goals-done">
              <Disclosure title={t("doneGroup", { count: done.length })} body="plain">
                <ul className="tp-goals-done__list">
                  {done.map((goal) => (
                    <li key={goal.id} className="tp-goal tp-goal--done">
                      <p className="tp-goal__title">{goal.title}</p>
                      <p className="tp-goal__meta">
                        {td(goal.domain)} ·{" "}
                        {goal.status === "achieved" && goal.achieved_at
                          ? t("achievedOn", {
                              date: format.dateTime(new Date(goal.achieved_at), { day: "numeric", month: "numeric", year: "numeric" }),
                            })
                          : t(`status.${goal.status === "achieved" ? "achieved" : "archived"}`)}
                      </p>
                      <div className="tp-textbtns">
                        <button type="button" className="tp-textbtn" onClick={() => setStatus(goal.id, "active")}>
                          {t("reactivate")}
                        </button>
                        <TwoStepButton className="tp-textbtn" label={t("delete")} confirmLabel={t("confirmDelete")} onConfirm={() => remove(goal.id)} />
                      </div>
                    </li>
                  ))}
                </ul>
              </Disclosure>
            </Group>
          )}
        </>
      )}
    </section>
  );
}
