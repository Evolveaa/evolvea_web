"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition, type FormEvent } from "react";
import RedeemInviteForm from "@/components/app/RedeemInviteForm";
import { Button, ConfirmDialog, OptionList, SettingsRow, Sheet, Switch, TextField, TextSizeControl, showToast } from "@/components/ds";
import { signOutAction } from "@/lib/auth/actions";
import {
  cancelSubscriptionAction,
  deleteChildAction,
  setSpeechConsentAction,
  updateChildAction,
} from "@/lib/parent/actions";

export interface ProfileChild {
  id: string;
  name: string;
  avatar: string;
  birthYear: number | null;
}

function childForm(child: ProfileChild, patch: { name?: string; birthYear?: number | null }) {
  const fd = new FormData();
  fd.set("child_id", child.id);
  fd.set("first_name", patch.name ?? child.name);
  fd.set("avatar", child.avatar);
  const year = patch.birthYear === undefined ? child.birthYear : patch.birthYear;
  fd.set("birth_year", year === null ? "" : String(year));
  return fd;
}

/**
 * Profil → Dieťa (DESIGN-WEB §3.4 group 1): Meno and Rok narodenia as settings
 * rows that open sheets; saved with `updateChildAction` (the stored emoji
 * avatar is kept as data and sent back unchanged).
 */
export function ChildRows({ child, years }: { child: ProfileChild; years: number[] }) {
  const t = useTranslations("evParent.profile");
  const router = useRouter();
  const [sheet, setSheet] = useState<"name" | "year" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const save = (patch: { name?: string; birthYear?: number | null }) =>
    startTransition(async () => {
      try {
        const res = await updateChildAction(null, childForm(child, patch));
        if (res?.ok) {
          setSheet(null);
          setError(null);
          showToast(t("saved"));
          router.refresh();
        } else {
          setError(res?.error === "fields" && patch.name !== undefined ? t("nameError") : t("saveError"));
        }
      } catch {
        setError(t("saveError"));
      }
    });
  const onName = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get("first_name") ?? "").trim();
    if (!name) {
      setError(t("nameError"));
      return;
    }
    save({ name });
  };
  const open = (s: "name" | "year") => {
    setError(null);
    setSheet(s);
  };

  return (
    <>
      <SettingsRow label={t("name")} value={child.name} onClick={() => open("name")} />
      <SettingsRow label={t("birthYear")} value={child.birthYear ?? t("birthYearUnset")} onClick={() => open("year")} />
      <Sheet open={sheet === "name"} onClose={() => setSheet(null)} title={t("name")}>
        <form className="profile-sheet-form" onSubmit={onName} noValidate>
          <TextField
            label={t("name")}
            name="first_name"
            defaultValue={child.name}
            maxLength={60}
            autoComplete="off"
            hint={t("nameHint")}
            error={error ?? undefined}
          />
          <Button type="submit" busy={pending}>
            {pending ? t("saving") : t("save")}
          </Button>
        </form>
      </Sheet>
      <Sheet open={sheet === "year"} onClose={() => setSheet(null)} title={t("birthYear")}>
        <OptionList<string>
          label={t("birthYear")}
          value={child.birthYear === null ? "" : String(child.birthYear)}
          options={[...years.map((y) => ({ value: String(y), label: String(y) })), { value: "", label: t("birthYearUnset") }]}
          onChange={(v) => save({ birthYear: v === "" ? null : Number(v) })}
        />
        {error && sheet === "year" && <p className="t-foot profile-sheet-error" role="alert">{error}</p>}
      </Sheet>
    </>
  );
}

/** Hlasové nahrávky (§3.4 group 4): consent switch, saved immediately (`setSpeechConsentAction`). */
export function VoiceConsentRow({ childId, initial }: { childId: string; initial: boolean }) {
  const t = useTranslations("evParent.profile");
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [pending, startTransition] = useTransition();
  const change = (next: boolean) => {
    setOn(next);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("child_id", childId);
      if (next) fd.set("consent", "on");
      try {
        await setSpeechConsentAction(fd);
        showToast(next ? t("voiceOn") : t("voiceOff"));
        router.refresh();
      } catch {
        setOn(!next);
        showToast(t("voiceError"));
      }
    });
  };
  return (
    <SettingsRow
      label={t("voiceSwitch")}
      className="profile-switch-row"
      control={(id) => <Switch labelledBy={id} checked={on} disabled={pending} onChange={(e) => change(e.target.checked)} />}
    />
  );
}

/** Nastavenia → "Veľkosť textu" with the inline A/A control (DS §6.25). */
export function TextSizeRow() {
  const t = useTranslations("ev");
  return <SettingsRow label={t("settings.textSizeLabel")} control={(id) => <TextSizeControl tone="raised" labelledBy={id} />} />;
}

/** Účet (§3.4 group 7, first part): "Pridať ďalšie dieťa" (sheet) and "Odhlásiť sa". */
export function AccountRows() {
  const t = useTranslations("evParent.profile");
  const [adding, setAdding] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <SettingsRow action label={t("addChild")} onClick={() => setAdding(true)} />
      <SettingsRow
        action
        label={t("signOut")}
        className={pending ? "is-pending" : undefined}
        onClick={() => startTransition(() => signOutAction())}
      />
      <Sheet open={adding} onClose={() => setAdding(false)} title={t("addChild")}>
        <RedeemInviteForm variant="sheet" onLinked={() => setAdding(false)} />
      </Sheet>
    </>
  );
}

/**
 * Účet, second group: "Zrušiť predplatné" (only when active) and "Vymazať údaje
 * dieťaťa". Both ask in a confirm dialog; the delete dialog says it cannot be undone.
 */
export function DangerRows({ childId, childName, canCancel }: { childId: string; childName: string; canCancel: boolean }) {
  const t = useTranslations("evParent.profile");
  const router = useRouter();
  const [dialog, setDialog] = useState<"cancel" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  const form = () => {
    const fd = new FormData();
    fd.set("child_id", childId);
    return fd;
  };
  return (
    <>
      {canCancel && <SettingsRow action label={t("cancelSub")} onClick={() => setDialog("cancel")} />}
      <SettingsRow action label={t("deleteChild")} onClick={() => setDialog("delete")} />
      <ConfirmDialog
        open={dialog === "cancel"}
        title={t("cancelSubTitle")}
        body={t("cancelSubBody")}
        confirmLabel={t("cancelSubConfirm")}
        cancelLabel={t("cancelSubKeep")}
        primary="cancel"
        busy={pending}
        onCancel={() => setDialog(null)}
        onConfirm={() =>
          startTransition(async () => {
            try {
              await cancelSubscriptionAction(form());
              setDialog(null);
              router.refresh();
            } catch {
              setDialog(null);
              showToast(t("saveError"));
            }
          })
        }
      />
      <ConfirmDialog
        open={dialog === "delete"}
        title={t("deleteTitle", { value: childName })}
        body={t("deleteBody")}
        confirmLabel={t("deleteConfirm")}
        cancelLabel={t("deleteKeep")}
        busy={pending}
        onCancel={() => setDialog(null)}
        onConfirm={() =>
          startTransition(async () => {
            try {
              await deleteChildAction(form());
              setDialog(null);
              router.replace("/app");
              router.refresh();
            } catch {
              showToast(t("deleteError"));
            }
          })
        }
      />
    </>
  );
}
