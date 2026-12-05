"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import { Button, SelectField, Sheet, TextField, showToast } from "@/components/ds";
import { ChildSheet, type KidOption } from "@/components/parent/ChildSheet";
import { ProfileAvatarPicker } from "@/components/parent/ProfileAvatarPicker";
import { ChildAvatar } from "@/components/v2/Avatars";
import { Card } from "@/components/v2/Card";
import { Numeral } from "@/components/v2/Type";
import { SphereRef } from "@/components/v2/Sphere";
import { V2Icon } from "@/components/v2/V2Icon";
import { avatarKey, childAvatarVariant } from "@/lib/parent/avatar";
import { updateChildAction } from "@/lib/parent/actions";

export interface ProfileChildData {
  id: string;
  name: string;
  /** stored `children.avatar` ("a1".."a6", or an old emoji) */
  avatar: string;
  birthYear: number | null;
}

/**
 * The child card of Profil (SPEC §4): the illustrated avatar, the first name in Fraunces, the age, the number of
 * conversations done together and a link to Pokrok, with a faint sphere in the corner. The pencil opens ONE sheet
 * for picture, name and year of birth. With several children a "Prepnúť dieťa" link opens the child switcher.
 */
export function ProfileChild({
  child,
  ageText,
  years,
  conversations,
  kids,
  preview,
}: {
  child: ProfileChildData;
  ageText: string | null;
  years: number[];
  conversations: number;
  kids: KidOption[];
  /** non-production preview: open the edit sheet at once (`?sheet=edit`); saving never calls the database */
  preview?: boolean;
}) {
  const t = useTranslations("evParent.profile");
  const te = useTranslations("evParent.profile.edit");
  const router = useRouter();
  const [open, setOpen] = useState(!!preview);
  const [variant, setVariant] = useState(childAvatarVariant(child.avatar, child.id));
  const [name, setName] = useState(child.name);
  const [year, setYear] = useState(child.birthYear === null ? "" : String(child.birthYear));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const shown = childAvatarVariant(child.avatar, child.id);

  const openSheet = () => {
    setVariant(shown);
    setName(child.name);
    setYear(child.birthYear === null ? "" : String(child.birthYear));
    setError(null);
    setOpen(true);
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    if (!name.trim()) {
      setError(t("nameError"));
      return;
    }
    setError(null);
    if (preview) {
      setOpen(false);
      return;
    }
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("child_id", child.id);
        fd.set("first_name", name.trim());
        fd.set("avatar", avatarKey(variant));
        fd.set("birth_year", year);
        const res = await updateChildAction(null, fd);
        if (res?.ok) {
          setOpen(false);
          showToast(t("saved"));
          router.refresh();
        } else {
          setError(res?.error === "fields" ? t("nameError") : t("saveError"));
        }
      } catch {
        setError(t("saveError"));
      }
    });
  };

  return (
    <Card as="section" tone="default" pad className="v2-pf-child" aria-label={child.name}>
      <SphereRef symbol="s" className="v2-sphere--faint v2-pf-child__orb" />
      <div className="v2-pf-child__top">
        <ChildAvatar variant={shown} size="l" className="v2-pf-child__av" />
        <div className="v2-pf-child__who">
          <h2 className="v2-d-m">{child.name}</h2>
          {ageText && <p className="v2-cap">{ageText}</p>}
        </div>
        <button type="button" className="v2-pf-edit" onClick={openSheet} aria-label={t("edit.open", { name: child.name })}>
          <V2Icon name="edit" size="s" />
        </button>
      </div>
      <div className="v2-pf-child__stat">
        {conversations > 0 ? (
          <div>
            <Numeral>{conversations}</Numeral>
            <p className="v2-cap">{t("conversations", { n: conversations })}</p>
          </div>
        ) : (
          <p className="v2-small">{t("noConversations")}</p>
        )}
        <Link href={conversations > 0 ? "/app/progress" : "/app"} className="v2-link">
          {conversations > 0 ? t("seeProgress") : t("startFirst")}
          <V2Icon name="chevR" />
        </Link>
      </div>
      {kids.length > 1 && (
        <div className="v2-pf-child__switch">
          <ChildSheet kids={kids} activeId={child.id} variant="switch" />
        </div>
      )}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={te("title")}
        footer={
          <Button type="submit" form="pf-edit-form" busy={pending}>
            {pending ? t("saving") : t("save")}
          </Button>
        }
      >
        <form id="pf-edit-form" className="v2-pf-form" onSubmit={save} noValidate>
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
          <SelectField label={t("birthYear")} name="birth_year" value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="">{t("birthYearUnset")}</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </SelectField>
        </form>
      </Sheet>
    </Card>
  );
}
