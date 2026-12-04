"use client";

import { useTranslations } from "next-intl";
import {
  useId,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { Icon, type IconName } from "./Icon";

/* ===========================================================================
   Form primitives — DESIGN-WEB §2.8. Native inputs (they work with server
   actions and FormData), DS look: 52 high, radius 14, --raised, inset 1px
   --control; focus = 2px --accent ring; error = 2px --text ring + info line.
   No red anywhere (rule 5).
   =========================================================================== */

/** Error line under a field (or above a form's button): 16px info icon + foot 500 --text. */
export function FieldError({ id, children, className }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <p id={id} className={["ds-field-error", className].filter(Boolean).join(" ")} role="alert">
      <Icon name="info" size={16} />
      <span>{children}</span>
    </p>
  );
}

interface FieldShellProps {
  id: string;
  label: ReactNode;
  /** visually hide the label (it must still exist for screen readers) */
  hideLabel?: boolean;
  optional?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  className?: string;
  children: ReactNode;
}

function FieldShell({ id, label, hideLabel, optional, hint, error, className, children }: FieldShellProps) {
  const t = useTranslations("ev");
  return (
    <div className={["ds-field", className].filter(Boolean).join(" ")}>
      <label htmlFor={id} className={hideLabel ? "visually-hidden" : "ds-field__label"}>
        {label}
        {optional && <span className="ds-field__optional"> {t("common.optional")}</span>}
      </label>
      {children}
      {error ? (
        <FieldError id={`${id}-error`}>{error}</FieldError>
      ) : hint ? (
        <p id={`${id}-hint`} className="ds-field__hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id: string, hint: ReactNode, error: ReactNode, extra?: string) =>
  [error ? `${id}-error` : hint ? `${id}-hint` : null, extra].filter(Boolean).join(" ") || undefined;

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: ReactNode;
  hideLabel?: boolean;
  /** "(nepovinné)" marker after the label */
  optional?: boolean;
  hint?: ReactNode;
  /** error text: sets aria-invalid, the 2px --text ring and the error line */
  error?: ReactNode;
  /** 'md' = 52 (forms), 'sm' = 40 (desktop tools, DESIGN-WEB §2.8) */
  size?: "md" | "sm";
  /** leading 18px icon (compact search fields) */
  icon?: IconName;
  /** invite-code look: 22/600, .14em tracking, uppercase, tabular */
  variant?: "text" | "code";
  fieldClassName?: string;
  ref?: Ref<HTMLInputElement>;
}

/** Labelled single-line input. Pass `id` when other code depends on it (e2e uses #email, #password). */
export function TextField({
  label,
  hideLabel,
  optional,
  hint,
  error,
  size = "md",
  icon,
  variant = "text",
  id,
  className,
  fieldClassName,
  ...input
}: TextFieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  const cls = [
    "ds-input",
    size === "sm" && "ds-input--sm",
    icon && "ds-input--with-icon",
    variant === "code" && "ds-input--code",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <FieldShell id={fid} label={label} hideLabel={hideLabel} optional={optional} hint={hint} error={error} className={fieldClassName}>
      <span className="ds-field__control">
        {icon && <Icon name={icon} size={18} className="ds-field__icon" />}
        <input
          {...input}
          id={fid}
          className={cls}
          aria-invalid={error ? true : input["aria-invalid"]}
          aria-describedby={describedBy(fid, hint, error, input["aria-describedby"])}
          {...(variant === "code" ? { autoCapitalize: "characters", autoCorrect: "off", spellCheck: false } : null)}
        />
      </span>
    </FieldShell>
  );
}

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: ReactNode;
  hideLabel?: boolean;
  optional?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  fieldClassName?: string;
  ref?: Ref<HTMLTextAreaElement>;
}

/** grow with the content up to the CSS max-height (240) where `field-sizing` is unsupported */
function autosize(el: HTMLTextAreaElement) {
  if (typeof CSS !== "undefined" && CSS.supports?.("field-sizing", "content")) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + 2}px`;
}

/** Labelled multi-line input: min-height 96, grows to 240 then scrolls. */
export function TextArea({ label, hideLabel, optional, hint, error, id, className, fieldClassName, onInput, ...area }: TextAreaProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} hideLabel={hideLabel} optional={optional} hint={hint} error={error} className={fieldClassName}>
      <textarea
        {...area}
        id={fid}
        className={["ds-input ds-input--area", className].filter(Boolean).join(" ")}
        aria-invalid={error ? true : area["aria-invalid"]}
        aria-describedby={describedBy(fid, hint, error, area["aria-describedby"])}
        onInput={(e) => {
          autosize(e.currentTarget);
          onInput?.(e);
        }}
      />
    </FieldShell>
  );
}

export interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  label: ReactNode;
  hideLabel?: boolean;
  optional?: boolean;
  hint?: ReactNode;
  error?: ReactNode;
  size?: "md" | "sm";
  fieldClassName?: string;
  children: ReactNode;
  ref?: Ref<HTMLSelectElement>;
}

/** Native select in the field look (forms that need a plain list, e.g. year of birth on desktop). */
export function SelectField({ label, hideLabel, optional, hint, error, size = "md", id, className, fieldClassName, children, ...select }: SelectFieldProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldShell id={fid} label={label} hideLabel={hideLabel} optional={optional} hint={hint} error={error} className={fieldClassName}>
      <span className="ds-field__control">
        <select
          {...select}
          id={fid}
          className={["ds-input", size === "sm" && "ds-input--sm", className].filter(Boolean).join(" ")}
          aria-invalid={error ? true : select["aria-invalid"]}
          aria-describedby={describedBy(fid, hint, error, select["aria-describedby"])}
        >
          {children}
        </select>
        <Icon name="chevron-down" size={18} className="ds-field__select-chevron" />
      </span>
    </FieldShell>
  );
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  /** the label (foot --soft); links inside it are --accent */
  children: ReactNode;
  error?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

/** 22px box, radius 6; checked = --accent fill with a 16px tick. The whole row is the 44px target. */
export function Checkbox({ children, error, id, className, ...input }: CheckboxProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <div className={className}>
      <label className="ds-check" htmlFor={fid}>
        <input
          {...input}
          id={fid}
          type="checkbox"
          className="ds-check__input"
          aria-invalid={error ? true : input["aria-invalid"]}
          aria-describedby={error ? `${fid}-error` : input["aria-describedby"]}
        />
        <span className="ds-check__box" aria-hidden="true">
          <Icon name="tick" size={16} />
        </span>
        <span className="ds-check__label">{children}</span>
      </label>
      {error && <FieldError id={`${fid}-error`}>{error}</FieldError>}
    </div>
  );
}

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "role"> {
  /** id of the visible label (e.g. a SettingsRow label: `control={(id) => <Switch labelledBy={id} />}`) */
  labelledBy?: string;
  /** accessible name when there is no visible label element */
  label?: string;
  ref?: Ref<HTMLInputElement>;
}

/** 51 × 31 switch, track --control (off) / --accent (on), white thumb. Native checkbox with role="switch". */
export function Switch({ labelledBy, label, className, ...input }: SwitchProps) {
  return (
    <span className={["ds-switch", className].filter(Boolean).join(" ")}>
      <input
        {...input}
        type="checkbox"
        role="switch"
        className="ds-switch__input"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : label}
      />
      <span className="ds-switch__track" aria-hidden="true" />
    </span>
  );
}

export interface RadioCardOption<T extends string> {
  value: T;
  label: ReactNode;
  hint?: ReactNode;
}

/**
 * Radio cards (registration role choice): the tier-choice geometry with a
 * 22px radio; selected = 2px --accent ring on --accent-tint. Native radios.
 */
export function RadioCards<T extends string>({
  name,
  options,
  value,
  defaultValue,
  onChange,
  legend,
  hideLegend,
  error,
  className,
  required,
}: {
  name: string;
  options: RadioCardOption<T>[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  legend: ReactNode;
  hideLegend?: boolean;
  error?: ReactNode;
  className?: string;
  required?: boolean;
}) {
  const id = useId();
  return (
    <fieldset className={["ds-field", className].filter(Boolean).join(" ")} aria-describedby={error ? `${id}-error` : undefined}>
      <legend className={hideLegend ? "visually-hidden" : "ds-field__label"}>{legend}</legend>
      <div className="ds-radio-cards">
        {options.map((o) => (
          <label key={o.value} className="ds-radio-card">
            <input
              type="radio"
              name={name}
              value={o.value}
              className="ds-radio-card__input"
              required={required}
              {...(value !== undefined
                ? { checked: value === o.value, onChange: () => onChange?.(o.value) }
                : { defaultChecked: defaultValue === o.value, onChange: () => onChange?.(o.value) })}
            />
            <span className="ds-radio-card__radio" aria-hidden="true" />
            <span className="ds-radio-card__text">
              <span className="ds-radio-card__label">{o.label}</span>
              {o.hint != null && <span className="ds-radio-card__hint">{o.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </fieldset>
  );
}

/**
 * Neutral segmented control (support level, list/grid): equal columns, height 36,
 * radius 10; selected thumb --raised + --shadow-thumb. Native radios (arrow keys work).
 */
export function Segmented<T extends string>({
  name,
  options,
  value,
  defaultValue,
  onChange,
  label,
  className,
}: {
  name: string;
  options: { value: T; label: ReactNode }[];
  value?: T;
  defaultValue?: T;
  onChange?: (value: T) => void;
  /** accessible name of the group */
  label: string;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={["ds-segmented", className].filter(Boolean).join(" ")}
      style={{ "--seg-count": options.length } as CSSProperties}
    >
      {options.map((o) => (
        <label key={o.value} className="ds-segmented__item">
          <input
            type="radio"
            name={name}
            value={o.value}
            className="ds-segmented__input"
            {...(value !== undefined
              ? { checked: value === o.value, onChange: () => onChange?.(o.value) }
              : { defaultChecked: defaultValue === o.value, onChange: (e: ChangeEvent<HTMLInputElement>) => e.target.checked && onChange?.(o.value) })}
          />
          <span>{o.label}</span>
        </label>
      ))}
    </div>
  );
}

/**
 * Stepper 98 × 36: `−  n  +` (number 14/600 tabular), each half a 44px hit
 * area, value announced politely. Controlled, or uncontrolled with `name` for
 * forms (a hidden input carries the value).
 */
export function Stepper({
  value: controlled,
  defaultValue = 1,
  min = 1,
  max = 7,
  onChange,
  name,
  decreaseLabel,
  increaseLabel,
  label,
  className,
}: {
  value?: number;
  defaultValue?: number;
  min?: number;
  max?: number;
  onChange?: (value: number) => void;
  name?: string;
  /** e.g. "Menej často" */
  decreaseLabel?: string;
  /** e.g. "Častejšie" */
  increaseLabel?: string;
  /** accessible name of the group, e.g. "Koľkokrát týždenne" */
  label?: string;
  className?: string;
}) {
  const t = useTranslations("ev");
  const [inner, setInner] = useState(defaultValue);
  const value = controlled ?? inner;
  const set = (n: number) => {
    const next = Math.min(max, Math.max(min, n));
    if (next === value) return;
    if (controlled === undefined) setInner(next);
    onChange?.(next);
  };
  return (
    <span role="group" aria-label={label} className={["ds-stepper", className].filter(Boolean).join(" ")}>
      <button
        type="button"
        className="ds-stepper__btn"
        aria-label={decreaseLabel ?? t("stepper.decrease")}
        aria-disabled={value <= min || undefined}
        onClick={() => set(value - 1)}
      >
        <Icon name="minus" size={16} />
      </button>
      <span className="ds-stepper__value" aria-live="polite">
        <span aria-hidden="true">{value}</span>
        <span className="visually-hidden">{t("stepper.value", { n: value })}</span>
      </span>
      <button
        type="button"
        className="ds-stepper__btn"
        aria-label={increaseLabel ?? t("stepper.increase")}
        aria-disabled={value >= max || undefined}
        onClick={() => set(value + 1)}
      >
        <Icon name="plus" size={16} />
      </button>
      {name && <input type="hidden" name={name} value={value} />}
    </span>
  );
}
