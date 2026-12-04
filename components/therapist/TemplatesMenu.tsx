"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button, FieldError, Icon, TextField } from "@/components/ds";
import TwoStepButton from "@/components/app/TwoStepButton";
import { deleteTemplateAction, saveTemplateAction, type ClinicalFormState } from "@/lib/therapist/clinical-actions";
import type { PlanTemplateRow, TemplateItem } from "@/lib/data/clinical";

/**
 * "Šablóny" menu of the plan builder: apply a saved template to the draft,
 * delete one, or save the current draft as a template. A popover under a
 * secondary compact button; closes on outside click / Escape (focus returns
 * to the trigger).
 */
export default function TemplatesMenu({
  templates,
  onApply,
  currentItems,
}: {
  templates: (PlanTemplateRow & { parsedItems: TemplateItem[] })[];
  /** Replaces the builder draft with the template's items. */
  onApply: (items: TemplateItem[]) => void;
  /** The builder's current draft — saved as a new template. */
  currentItems: TemplateItem[];
}) {
  const t = useTranslations("therapist.templates");
  const tt = useTranslations("evTherapist.builder");
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [rowError, setRowError] = useState(false);
  const [, startTransition] = useTransition();
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const [state, action, pending] = useActionState<ClinicalFormState, FormData>(saveTemplateAction, null);

  // successful save → clear the mini-form, keep the popover open as feedback
  // (render-time adjustment instead of an effect, per React guidance)
  const [seenState, setSeenState] = useState<ClinicalFormState>(null);
  if (state !== seenState) {
    setSeenState(state);
    if (state?.ok) setFormKey((k) => k + 1);
  }

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function remove(templateId: string) {
    setRowError(false);
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("template_id", templateId);
        const res = await deleteTemplateAction(fd);
        if (res?.error) setRowError(true);
      } catch {
        setRowError(true);
      }
    });
  }

  function apply(items: TemplateItem[]) {
    onApply(items);
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div className="tp-pop-wrap" ref={wrapRef}>
      <button
        ref={triggerRef}
        type="button"
        className="ds-btn ds-btn--secondary ds-btn--compact"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="ds-btn__label">{t("trigger")}</span>
        <Icon name="chevron-down" size={18} />
      </button>

      {open && (
        <div className="tp-pop" role="group" aria-label={t("trigger")}>
          {rowError && <FieldError>{t("errors.unknown")}</FieldError>}

          {templates.length === 0 ? (
            <p className="tp-pop__empty t-callout t-soft">{t("empty")}</p>
          ) : (
            <ul className="tp-pop__list">
              {templates.map((template) => (
                <li key={template.id} className="tp-pop__item">
                  <span className="tp-pop__text">
                    <span className="tp-pop__title">{template.title}</span>
                    <span className="tp-pop__meta">
                      {t("count", { count: template.parsedItems.length })}
                      {template.description ? ` · ${template.description}` : ""}
                    </span>
                  </span>
                  {currentItems.length > 0 ? (
                    <TwoStepButton
                      label={t("apply")}
                      confirmLabel={t("confirmApply")}
                      onConfirm={() => apply(template.parsedItems)}
                    />
                  ) : (
                    <Button variant="secondary" size="xs" block={false} onClick={() => apply(template.parsedItems)}>
                      {t("apply")}
                    </Button>
                  )}
                  <TwoStepButton
                    label="×"
                    confirmLabel={t("confirmDelete")}
                    ariaLabel={`${t("deleteLabel")}: ${template.title}`}
                    onConfirm={() => remove(template.id)}
                  />
                </li>
              ))}
            </ul>
          )}

          <form key={formKey} action={action} className="tp-pop__form">
            <p className="tp-pop__h t-over">{t("saveTitle")}</p>
            {state?.error && <FieldError>{t(`errors.${state.error}`)}</FieldError>}
            {state?.ok && (
              <p role="status" className="tp-pop__ok t-foot">
                {tt("templateSaved")}
              </p>
            )}
            <input type="hidden" name="items" value={JSON.stringify(currentItems)} />
            <TextField label={t("form.title")} name="title" maxLength={200} required size="sm" />
            <TextField label={t("form.description")} name="description" maxLength={600} size="sm" />
            <Button type="submit" variant="secondary" size="compact" block disabled={pending || currentItems.length === 0} busy={pending}>
              {pending ? t("form.saving") : t("form.submit")}
            </Button>
            {currentItems.length === 0 && <p className="tp-pop__hint t-foot t-soft">{t("emptyDraftHint")}</p>}
          </form>
        </div>
      )}
    </div>
  );
}
