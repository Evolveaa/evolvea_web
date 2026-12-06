"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import { Button, Sheet, TextField, showToast } from "@/components/ds";
import { ChildSheet, type KidOption } from "@/components/parent/ChildSheet";
import { AgeChips, ProfileAddChild, ageChipOf, appYear } from "@/components/parent/ProfileAddChild";
import { ProfileAvatarPicker } from "@/components/parent/ProfileAvatarPicker";
import { ChildAvatar } from "@/components/v2/Avatars";
import { Card } from "@/components/v2/Card";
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
 * The child card of Profil (SPEC §4): the illustrated avatar, the first name in Fraunces, the age and one quiet line
 * of what was done together ("2 rozhovory · 14 cvičení"; nothing yet → a link to pick the first conversation), with a
 * faint sphere in the corner. The pencil opens ONE sheet for picture, name and age (chips 6–12). With several
 * children a "Prepnúť dieťa" link opens the child switcher. Under the card, one quiet "Pridať ďalšie dieťa".
 */
export function ProfileChild({
  child,
  ageText,
  conversations,
  exercises,
  kids,
  preview,
}: {
  child: ProfileChildData;
  ageText: string | null;
  /** distinct finished conversations (the Pokrok number) */
  conversations: number;
  /** distinct finished exercises from a therapist's plan */
  exercises: number;
  kids: KidOption[];
  /** non-production preview: open the edit or add sheet at once (`?sheet=edit|add`); saving never calls the database */
  preview?: "edit" | "add";
}) {
  const t = useTranslations("evParent.profile");
  const te = useTranslations("evParent.profile.edit");
  const router = useRouter();
  const [open, setOpen] = useState(preview === "edit");
  const [adding, setAdding] = useState(preview === "add");
  const [variant, setVariant] = useState(childAvatarVariant(child.avatar, child.id));
  const [name, setName] = useState(child.name);
  const [age, setAge] = useState<number | null>(ageChipOf(child.birthYear, appYear()));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const shown = childAvatarVariant(child.avatar, child.id);
  /* a stored year outside 6–12 stays as it is unless a chip is chosen; with no year at all the age is required */
  const ageMissing = age === null && child.birthYear === null;
  const stat = [
    conversations > 0 && t("statConversations", { n: conversations }),
    exercises > 0 && t("statExercises", { n: exercises }),
  ]
    .filter(Boolean)
    .join(" · ");

  const openSheet = () => {
    setVariant(shown);
    setName(child.name);
    setAge(ageChipOf(child.birthYear, appYear()));
    setError(null);
    setOpen(true);
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (pending || ageMissing) return;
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
        fd.set("birth_year", age !== null ? String(appYear() - age) : child.birthYear === null ? "" : String(child.birthYear));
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
    <>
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
          {stat ? (
            <p className="v2-small">{stat}</p>
          ) : (
            <>
              <p className="v2-small">{t("noConversations")}</p>
              <Link href="/app" className="v2-link">
                {t("startFirst")}
                <V2Icon name="chevR" />
              </Link>
            </>
          )}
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
            <Button type="submit" form="pf-edit-form" busy={pending} disabled={ageMissing}>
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
            <AgeChips value={age} onChange={setAge} />
          </form>
        </Sheet>
      </Card>

      <button type="button" className="v2-pf-addchild" onClick={() => setAdding(true)}>
        <V2Icon name="people" size="s" />
        {t("addChild")}
      </button>
      <Sheet open={adding} onClose={() => setAdding(false)} title={t("addChild")}>
        <ProfileAddChild onDone={() => setAdding(false)} dry={!!preview} />
      </Sheet>
    </>
  );
}
