"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { showToast } from "@/components/ds/Toasts";
import { ApAlert, ApSheet } from "@/components/ios/Overlays";
import { Ic, Spinner } from "@/components/ios/ui";
import { clearAllDrafts } from "@/lib/conversation/draft";
import { appHome } from "@/lib/native/bridge";
import { deleteChildAction } from "@/lib/parent/actions";
import { deleteAccountAction } from "@/lib/parent/profile-actions";

/** "Vymazať údaje dieťaťa": a red row, an alert asks first (the safe "Ponechať údaje" is the focused one). */
export function DeleteChildData({ childId, childName }: { childId: string; childName: string }) {
  const t = useTranslations("evParent.profile");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <button type="button" className="ap-row ap-row--center ap-red" onClick={() => setOpen(true)}>
        {t("deleteChild")}
      </button>
      <ApAlert
        variant="alert"
        open={open}
        title={t("deleteTitle")}
        body={t("deleteBodySolo", { name: childName })}
        confirmLabel={t("deleteConfirm")}
        cancelLabel={t("deleteKeep")}
        destructive
        busy={pending}
        onCancel={() => setOpen(false)}
        onConfirm={() =>
          startTransition(async () => {
            try {
              const fd = new FormData();
              fd.set("child_id", childId);
              await deleteChildAction(fd);
              setOpen(false);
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

/**
 * "Vymazať účet a údaje": a row that opens a sheet with the three things that go, the word to type (VYMAZAŤ) and the
 * red "Vymazať účet natrvalo". Done: "Účet je vymazaný" and one button out.
 */
export function DeleteAccount({ preview }: { preview?: "delete-account" | "deleted" }) {
  const t = useTranslations("evV2.ios");
  const ta = useTranslations("evParent.profile.acct");
  const [open, setOpen] = useState(preview === "delete-account" || preview === "deleted");
  const [wiped, setWiped] = useState(preview === "deleted");
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const word = ta("deleteWord");
  /* compared without diacritics: "VYMAZAT" works on a keyboard where "Ť" needs a long press */
  const norm = (x: string) => x.normalize("NFD").replace(/\p{M}/gu, "").trim().toLocaleUpperCase();
  const typedOk = norm(typed) === norm(word);

  const typeParts = ta("typeLabel", { word }).split(word);

  const close = () => {
    setOpen(false);
    setTyped("");
    setError(null);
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
        } else setError(res.error === "only_parent" ? ta("deleteOnlyParent") : ta("deleteError"));
      } catch {
        setError(ta("deleteError"));
      }
    });
  };
  const leave = () => window.location.assign(appHome());

  return (
    <>
      <button type="button" className="ap-row ap-row--center ap-red" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {t("deleteAccount")}
      </button>
      <ApSheet open={open} onClose={wiped ? leave : close} title={wiped ? ta("deletedTitle") : ta("deleteTitle")}>
        {wiped ? (
          <div role="status">
            <p className="ap-body ap-sec">{ta("deletedLead")}</p>
            <button type="button" className="ap-btn ap-btn--wide" style={{ marginTop: 20 }} onClick={leave}>
              {ta("deletedAction")}
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              wipe();
            }}
            noValidate
          >
            <ul className="ap-group ap-bullets">
              {(["a", "bSolo", "c"] as const).map((k) => (
                <li key={k}>
                  <span className="ap-row__ic" style={{ color: "var(--red)" }}>
                    <Ic.x size={16} />
                  </span>
                  <span className="ap-grow">{ta(`lose.${k}`)}</span>
                </li>
              ))}
            </ul>
            <p className="ap-gf">{ta("irreversible")}</p>
            <div className="ap-sp-s" />
            <div className="ap-group">
              <label className="ap-field">
                <span className="ap-vh">{ta("typeLabel", { word })}</span>
                <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={word} enterKeyHint="done" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
              </label>
            </div>
            <p className="ap-gf" aria-hidden="true">
              {typeParts[0]}
              <b>{word}</b>
              {typeParts.slice(1).join(word)}
            </p>
            {error && <p className="ap-gf ap-red">{error}</p>}
            <button type="submit" className="ap-btn ap-btn--red ap-btn--wide" style={{ marginTop: 20 }} disabled={!typedOk} aria-busy={pending || undefined}>
              {pending ? <Spinner label={ta("deleting")} /> : ta("deleteConfirm")}
            </button>
          </form>
        )}
      </ApSheet>
    </>
  );
}
