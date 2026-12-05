"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMemo, useState, useTransition, type FormEvent } from "react";
import { Button, SelectField, TextField, showToast } from "@/components/ds";
import { ProfileAvatarPicker } from "@/components/parent/ProfileAvatarPicker";
import { addOwnChildAction } from "@/lib/parent/profile-actions";
import { avatarKey, birthYearOptions } from "@/lib/parent/avatar";

/**
 * "Pridať ďalšie dieťa": the parent adds their OWN child, no code needed (create_own_child): picture, first name,
 * year of birth. The new child becomes the active one. `dry` (non-production preview) never calls the database. Used in the Profil account box and in the child switcher.
 */
export function ProfileAddChild({ onDone, dry }: { onDone: () => void; dry?: boolean }) {
  const t = useTranslations("evParent.profile");
  const router = useRouter();
  const [variant, setVariant] = useState(0);
  const [name, setName] = useState("");
  const [year, setYear] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const years = useMemo(() => birthYearOptions(new Date().getFullYear()), []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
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
        const res = await addOwnChildAction({ name, birthYear: year === "" ? null : Number(year), avatar: avatarKey(variant) });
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
      <SelectField label={t("birthYear")} name="birth_year" value={year} onChange={(e) => setYear(e.target.value)} optional>
        <option value="">{t("birthYearUnset")}</option>
        {years.map((y) => (
          <option key={y} value={y}>
            {y}
          </option>
        ))}
      </SelectField>
      <Button type="submit" busy={pending}>
        {pending ? t("saving") : t("add.submit")}
      </Button>
    </form>
  );
}
