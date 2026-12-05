"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button, ConfirmDialog, Sheet, TextField, showToast } from "@/components/ds";
import { ProfileAddChild } from "@/components/parent/ProfileAddChild";
import { ProfileRow } from "@/components/parent/ProfileRow";
import { StateArt } from "@/components/v2/Art";
import { Card } from "@/components/v2/Card";
import { V2Icon } from "@/components/v2/V2Icon";
import { signOutAction } from "@/lib/auth/actions";
import { cancelSubscriptionAction, deleteChildAction } from "@/lib/parent/actions";
import { deleteAccountAction } from "@/lib/parent/profile-actions";
import { clearAllDrafts } from "@/lib/conversation/draft";
import { appHome } from "@/lib/native/bridge";

type Dialog = "cancel" | "child" | null;
export type AccountPreview = "add" | "delete-account" | "deleted";

/**
 * The account box of Profil (outline card): Odhlásiť sa, Pridať ďalšie dieťa, Vymazať údaje dieťaťa and — last and
 * strongest — Vymazať účet. Data of one child is confirmed in a dialog; the whole account in a sheet that lists what
 * goes and wants the word typed. `canCancel` is false while billing is paused (nothing about subscriptions shows).
 */
export function ProfileAccount({
  childId,
  childName,
  canCancel,
  preview,
}: {
  childId: string;
  childName: string;
  canCancel: boolean;
  preview?: AccountPreview;
}) {
  const t = useTranslations("evParent.profile");
  const ta = useTranslations("evParent.profile.acct");
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [adding, setAdding] = useState(preview === "add");
  const [wiping, setWiping] = useState(preview === "delete-account" || preview === "deleted");
  const [wiped, setWiped] = useState(preview === "deleted");
  const [typed, setTyped] = useState("");
  const [wipeError, setWipeError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [signing, startSigning] = useTransition();

  const childForm = () => {
    const fd = new FormData();
    fd.set("child_id", childId);
    return fd;
  };
  const word = ta("deleteWord");
  const typedOk = typed.trim().toLocaleUpperCase() === word.toLocaleUpperCase();

  const closeWipe = () => {
    setWiping(false);
    setTyped("");
    setWipeError(null);
  };
  const wipe = () => {
    if (!typedOk || pending) return;
    if (preview) {
      setWiped(true);
      return;
    }
    startTransition(async () => {
      try {
        const res = await deleteAccountAction();
        if (res.ok) {
          // nothing of the deleted family stays in this browser: drafts (the child's answers) and per-child cookies
          clearAllDrafts();
          setWiped(true);
        }
        else setWipeError(res.error === "only_parent" ? ta("deleteOnlyParent") : ta("deleteError"));
      } catch {
        setWipeError(ta("deleteError"));
      }
    });
  };

  return (
    <>
      <Card as="section" tone="outline" className="v2-pf-card v2-pf-card--acct" aria-label={t("account")}>
        <ProfileRow icon="logout" label={t("signOut")} onClick={() => startSigning(() => signOutAction())} busy={signing} />
        <ProfileRow icon="people" label={t("addChild")} onClick={() => setAdding(true)} />
        {canCancel && <ProfileRow icon="clock" label={t("cancelSub")} onClick={() => setDialog("cancel")} />}
        <ProfileRow icon="trash" label={t("deleteChild")} onClick={() => setDialog("child")} tone="danger" />
        <ProfileRow icon="x" label={ta("delete")} caption={ta("deleteCaption")} onClick={() => setWiping(true)} tone="danger" />
      </Card>

      <Sheet open={adding} onClose={() => setAdding(false)} title={t("addChild")}>
        <ProfileAddChild onDone={() => setAdding(false)} dry={!!preview} />
      </Sheet>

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
              await cancelSubscriptionAction(childForm());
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
        open={dialog === "child"}
        title={t("deleteTitle", { value: childName })}
        body={t("deleteBody")}
        confirmLabel={t("deleteConfirm")}
        cancelLabel={t("deleteKeep")}
        busy={pending}
        onCancel={() => setDialog(null)}
        onConfirm={() =>
          startTransition(async () => {
            try {
              await deleteChildAction(childForm());
              setDialog(null);
              router.replace("/app");
              router.refresh();
            } catch {
              showToast(t("deleteError"));
            }
          })
        }
      />

      <Sheet
        open={wiping}
        onClose={wiped ? () => window.location.assign(appHome()) : closeWipe}
        title={wiped ? ta("deletedTitle") : ta("deleteTitle")}
        footer={
          wiped ? (
            <Button onClick={() => window.location.assign(appHome())}>{ta("deletedAction")}</Button>
          ) : (
            <div className="v2-pf-foot-acts">
              <Button
                type="submit"
                form="pf-wipe-form"
                busy={pending}
                disabled={!typedOk}
                className="v2-pf-danger-btn"
              >
                {pending ? ta("deleting") : ta("deleteConfirm")}
              </Button>
              <Button variant="secondary" onClick={closeWipe}>
                {ta("keep")}
              </Button>
            </div>
          )
        }
      >
        {wiped ? (
          <div className="v2-pf-done" role="status">
            <StateArt name="account-deleted" />
            <p className="v2-small">{ta("deletedLead")}</p>
          </div>
        ) : (
          <form
            id="pf-wipe-form"
            className="v2-pf-form"
            onSubmit={(e) => {
              e.preventDefault();
              wipe();
            }}
            noValidate
          >
            <ul className="v2-pf-lose">
              {(["a", "b", "c"] as const).map((k) => (
                <li key={k}>
                  <V2Icon name="trash" size="s" />
                  <span>{ta(`lose.${k}`)}</span>
                </li>
              ))}
            </ul>
            <p className="v2-small">{ta("irreversible")}</p>
            <TextField
              label={ta("typeLabel", { word })}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              error={wipeError ?? undefined}
            />
          </form>
        )}
      </Sheet>
    </>
  );
}
