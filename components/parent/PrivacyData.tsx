"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Button, ConfirmDialog, Sheet, TextField, showToast } from "@/components/ds";
import { ProfileRow } from "@/components/parent/ProfileRow";
import { StateArt } from "@/components/v2/Art";
import { Card } from "@/components/v2/Card";
import { V2Icon } from "@/components/v2/V2Icon";
import { deleteChildAction } from "@/lib/parent/actions";
import { deleteAccountAction } from "@/lib/parent/profile-actions";
import { clearAllDrafts } from "@/lib/conversation/draft";
import { appHome } from "@/lib/native/bridge";

type Dialog = "child" | null;
export type AccountPreview = "delete-account" | "deleted";

/**
 * "Vaše údaje" on Súkromie a údaje: Vymazať údaje dieťaťa and — last and strongest — Vymazať účet. These two live
 * here, not on the main Profil (where they alarmed a parent who is still deciding whether to trust the app). Data of
 * one child is confirmed in a dialog whose safe "Ponechať údaje" is the filled, focused button; the whole account in
 * a sheet that lists what goes and wants the word typed.
 */
export function PrivacyData({
  childId,
  childName,
  therapist = false,
  preview,
}: {
  childId: string;
  childName: string;
  /** therapist features on (lib/therapist.ts): the deletion texts then mention plan and messages */
  therapist?: boolean;
  preview?: AccountPreview;
}) {
  const t = useTranslations("evParent.profile");
  const ta = useTranslations("evParent.profile.acct");
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [wiping, setWiping] = useState(preview === "delete-account" || preview === "deleted");
  const [wiped, setWiped] = useState(preview === "deleted");
  const [typed, setTyped] = useState("");
  const [wipeError, setWipeError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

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
      <Card as="section" tone="outline" className="v2-pf-card v2-pf-card--acct" aria-labelledby="priv-data-h">
        <h2 className="v2-pf-card__h" id="priv-data-h">
          {t("yourData")}
        </h2>
        <ProfileRow icon="trash" label={t("deleteChild")} onClick={() => setDialog("child")} tone="danger" />
        <ProfileRow icon="x" label={ta("delete")} caption={ta("deleteCaption")} onClick={() => setWiping(true)} tone="danger" />
      </Card>

      <ConfirmDialog
        open={dialog === "child"}
        title={t("deleteTitle", { value: childName })}
        body={t(therapist ? "deleteBody" : "deleteBodySolo")}
        confirmLabel={t("deleteConfirm")}
        cancelLabel={t("deleteKeep")}
        primary="cancel"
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
              {(["a", therapist ? "b" : "bSolo", "c"] as const).map((k) => (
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
