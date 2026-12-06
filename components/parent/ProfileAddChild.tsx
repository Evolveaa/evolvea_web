"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { Button, TextField, showToast } from "@/components/ds";
import { ProfileAvatarPicker } from "@/components/parent/ProfileAvatarPicker";
import { ONBOARDING_AGES } from "@/lib/onboarding/child";
import { addOwnChildAction } from "@/lib/parent/profile-actions";
import { avatarKey } from "@/lib/parent/avatar";

/** The calendar year in the app's timezone (the age ↔ year of birth arithmetic of the child forms). */
export function appYear(now: Date = new Date()): number {
  return Number(now.toLocaleDateString("en-US", { timeZone: "Europe/Bratislava", year: "numeric" }));
}

/** The chip to preselect for a stored year of birth: its age when it is one of the chips (6–12), otherwise none. */
export function ageChipOf(birthYear: number | null, year: number): number | null {
  if (birthYear === null) return null;
  const age = year - birthYear;
  return (ONBOARDING_AGES as readonly number[]).includes(age) ? age : null;
}

/**
 * "Vek dieťaťa": one row of chips 6–12, the same as onboarding step 3 (a radio group, arrow keys move the choice).
 * Shared by "Pridať ďalšie dieťa" and the child edit sheet of Profil.
 */
export function AgeChips({ value, onChange }: { value: number | null; onChange: (age: number) => void }) {
  const t = useTranslations("evParent.profile");
  const tc = useTranslations("evParent.child");
  const id = useId();
  const keys = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const k = (i + d + ONBOARDING_AGES.length) % ONBOARDING_AGES.length;
    onChange(ONBOARDING_AGES[k]);
    (e.currentTarget.parentElement?.children[k] as HTMLElement | undefined)?.focus();
  };
  return (
    <div role="radiogroup" aria-labelledby={`${id}-l`} className="v2-pf-agegroup">
      <p id={`${id}-l`} className="v2-pf-agelabel">
        {t("ageLabel")}
      </p>
      <div className="v2-pf-ages">
        {ONBOARDING_AGES.map((a, i) => (
          <button
            key={a}
            type="button"
            role="radio"
            aria-checked={value === a}
            aria-label={tc("age", { n: a })}
            tabIndex={value === a || (value === null && i === 0) ? 0 : -1}
            className={["v2-chip", "v2-pf-age", value === a && "v2-chip--on"].filter(Boolean).join(" ")}
            onClick={() => onChange(a)}
            onKeyDown={(e) => keys(e, i)}
          >
            <span className="v2-num" aria-hidden="true">
              {a}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * "Pridať ďalšie dieťa": the parent adds their OWN child, no code needed (create_own_child): picture, first name and
 * age (chips 6–12, required; stored as the year of birth). The new child becomes the active one. `dry`
 * (non-production preview) never calls the database. Used under the Profil child card and in the child switcher.
 */
export function ProfileAddChild({ onDone, dry }: { onDone: () => void; dry?: boolean }) {
  const t = useTranslations("evParent.profile");
  const router = useRouter();
  const [variant, setVariant] = useState(0);
  const [name, setName] = useState("");
  const [age, setAge] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (pending || age === null) return;
    if (!name.trim()) {
      setError(t("nameError"));
      return;
    }
    setError(null);
    if (dry) {
      onDone();
      return;
    }
    startTransition(async () => {
      try {
        const res = await addOwnChildAction({ name, birthYear: appYear() - age, avatar: avatarKey(variant) });
        if (res.ok) {
          showToast(t("add.done", { name: name.trim() }));
          onDone();
          router.refresh();
        } else {
          setError(res.error === "too_many_children" ? t("add.tooMany") : res.error === "fields" ? t("nameError") : t("add.error"));
        }
      } catch {
        setError(t("add.error"));
      }
    });
  };

  return (
    <form className="v2-pf-form" onSubmit={submit} noValidate>
      <ProfileAvatarPicker value={variant} onChange={setVariant} />
      <TextField
        label={t("name")}
        name="first_name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        maxLength={60}
        autoComplete="off"
        hint={t("nameHint")}
        error={error ?? undefined}
      />
      <AgeChips value={age} onChange={setAge} />
      <Button type="submit" busy={pending} disabled={age === null}>
        {pending ? t("saving") : t("add.submit")}
      </Button>
    </form>
  );
}
