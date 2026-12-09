"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { showToast } from "@/components/ds/Toasts";
import { ApAlert } from "@/components/ios/Overlays";
import { signOutAction } from "@/lib/auth/actions";
import { cancelSubscriptionAction } from "@/lib/parent/actions";

/**
 * The sign-out group of Profil: one centred red "Odhlásiť sa". Only while billing is on (`canCancel`) a plain
 * "Zrušiť predplatné" row precedes it (billing is paused: nothing about subscriptions shows).
 */
export function ProfileAccount({ canCancel, childId }: { canCancel: boolean; childId: string }) {
  const t = useTranslations("evParent.profile");
  const router = useRouter();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [signing, startSigning] = useTransition();

  return (
    <>
      <div className="ap-group">
        {canCancel && (
          <button type="button" className="ap-row" onClick={() => setCancelOpen(true)}>
            {t("cancelSub")}
          </button>
        )}
        <button type="button" className="ap-row ap-red" style={{ justifyContent: "center" }} onClick={() => startSigning(() => signOutAction())} aria-busy={signing || undefined}>
          {t("signOut")}
        </button>
      </div>
      <ApAlert
        variant="alert"
        open={cancelOpen}
        title={t("cancelSubTitle")}
        body={t("cancelSubBody")}
        confirmLabel={t("cancelSubConfirm")}
        cancelLabel={t("cancelSubKeep")}
        destructive
        busy={pending}
        onCancel={() => setCancelOpen(false)}
        onConfirm={() =>
          startTransition(async () => {
            try {
              const fd = new FormData();
              fd.set("child_id", childId);
              await cancelSubscriptionAction(fd);
              setCancelOpen(false);
              router.refresh();
            } catch {
              setCancelOpen(false);
              showToast(t("saveError"));
            }
          })
        }
      />
    </>
  );
}
