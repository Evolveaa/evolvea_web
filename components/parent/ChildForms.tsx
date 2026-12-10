"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { showToast } from "@/components/ds/Toasts";
import { Spinner } from "@/components/ios/ui";
import { ONBOARDING_AGES } from "@/lib/onboarding/child";
import { avatarKey, childAvatarVariant } from "@/lib/parent/avatar";
import { updateChildAction } from "@/lib/parent/actions";
import { DeleteChildData } from "@/components/parent/PrivacyData";
import { addOwnChildAction } from "@/lib/parent/profile-actions";

/** The calendar year in the app's timezone (the age ↔ year of birth arithmetic of the child forms). */
export function appYear(now: Date = new Date()): number {
  return Number(now.toLocaleDateString("en-US", { timeZone: "Europe/Bratislava", year: "numeric" }));
}

/** The segment to preselect for a stored year of birth: its age when it is one of 6–12, otherwise none. */
export function ageChipOf(birthYear: number | null, year: number): number | null {
  if (birthYear === null) return null;
  const age = year - birthYear;
  return (ONBOARDING_AGES as readonly number[]).includes(age) ? age : null;
}

/** "Vek": a segmented control 6 … 12 (a radio group; arrow keys move the choice). */
export function AgeSegmented({ value, onChange }: { value: number | null; onChange: (age: number) => void }) {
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
    <div>
      <div className="ap-gh" id={`${id}-l`}>
        {t("ageLabel")}
      </div>
      <div className="ap-seg" role="radiogroup" aria-labelledby={`${id}-l`}>
        {ONBOARDING_AGES.map((a, i) => (
          <button
            key={a}
            type="button"
            role="radio"
            aria-checked={value === a}
            aria-label={tc("age", { n: a })}
            tabIndex={value === a || (value === null && i === 0) ? 0 : -1}
            onClick={() => onChange(a)}
            onKeyDown={(e) => keys(e, i)}
          >
            {a}
          </button>
        ))}
      </div>
    </div>
  );
}

/** "Pridať ďalšie dieťa": name + age (6–12, required). The new child becomes the active one. */
export function AddChildForm({ onDone }: { onDone: () => void }) {
  const t = useTranslations("evParent.profile");
  const router = useRouter();
  const [name, setName] = useState("");
  const [age, setAge] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (pending || age === null) return;
    if (!name.trim()) {
      setError(t("nameError"));
      return;
    }
    setError(null);
    start(async () => {
      try {
        const res = await addOwnChildAction({ name, birthYear: appYear() - age, avatar: avatarKey(0) });
        if (res.ok) {
          showToast(t("add.done", { name: name.trim() }));
          onDone();
          router.refresh();
        } else setError(res.error === "too_many_children" ? t("add.tooMany") : res.error === "fields" ? t("nameError") : t("add.error"));
      } catch {
        setError(t("add.error"));
      }
    });
  };
  return (
    <form onSubmit={submit} noValidate>
      <div className="ap-group">
        <label className="ap-field">
          <span className="ap-vh">{t("name")}</span>
          <input name="first_name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="off" placeholder={t("name")} autoFocus />
        </label>
      </div>
      {error && <p className="ap-gf ap-red">{error}</p>}
      <div className="ap-sp-s" />
      <AgeSegmented value={age} onChange={setAge} />
      <div className="ap-sp-s" />
      <button type="submit" className="ap-btn ap-btn--wide" disabled={age === null || !name.trim()} aria-busy={pending || undefined}>
        {pending ? <Spinner label={t("saving")} /> : t("add.submit")}
      </button>
    </form>
  );
}

/** "Upraviť dieťa": name + age. The red delete row is the last group. */
export function EditChildForm({
  child,
  onDone,
}: {
  child: { id: string; name: string; avatar: string; birthYear: number | null };
  onDone: () => void;
}) {
  const t = useTranslations("evParent.profile");
  const tv = useTranslations("evV2");
  const router = useRouter();
  const [name, setName] = useState(child.name);
  const [age, setAge] = useState<number | null>(ageChipOf(child.birthYear, appYear()));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  /* a stored year outside 6–12 stays as it is unless a segment is chosen; with no year at all the age is required */
  const ageMissing = age === null && child.birthYear === null;
  const unchanged = name.trim() === child.name && age === ageChipOf(child.birthYear, appYear());
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (pending || ageMissing) return;
    if (!name.trim()) {
      setError(t("nameError"));
      return;
    }
    setError(null);
    start(async () => {
      try {
        const fd = new FormData();
        fd.set("child_id", child.id);
        fd.set("first_name", name.trim());
        fd.set("avatar", avatarKey(childAvatarVariant(child.avatar, child.id)));
        fd.set("birth_year", age !== null ? String(appYear() - age) : child.birthYear === null ? "" : String(child.birthYear));
        const res = await updateChildAction(null, fd);
        if (res?.ok) {
          showToast(t("saved"));
          onDone();
          router.refresh();
        } else setError(res?.error === "fields" ? t("nameError") : t("saveError"));
      } catch {
        setError(t("saveError"));
      }
    });
  };
  return (
    <form onSubmit={submit} noValidate>
      <div className="ap-group">
        <label className="ap-field">
          <span className="ap-vh">{t("name")}</span>
          <input name="first_name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="off" placeholder={t("name")} />
        </label>
      </div>
      {error && <p className="ap-gf ap-red">{error}</p>}
      <div className="ap-sp-s" />
      <AgeSegmented value={age} onChange={setAge} />
      <div className="ap-sp-s" />
      <button type="submit" className="ap-btn ap-btn--wide" disabled={ageMissing || !name.trim() || unchanged} aria-busy={pending || undefined}>
        {pending ? <Spinner label={t("saving")} /> : t("save")}
      </button>
      <div className="ap-sp" />
      <div className="ap-group">
        <DeleteChildData childId={child.id} childName={child.name} />
      </div>
      <p className="ap-gf">{tv("ios.deleteChildFoot")}</p>
    </form>
  );
}
