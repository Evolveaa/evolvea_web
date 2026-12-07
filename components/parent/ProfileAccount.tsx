"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { ConfirmDialog, showToast } from "@/components/ds";
import { ProfileRow } from "@/components/parent/ProfileRow";
import { Card } from "@/components/v2/Card";
import { signOutAction } from "@/lib/auth/actions";
import { cancelSubscriptionAction } from "@/lib/parent/actions";

type Dialog = "cancel" | null;

/**
 * The account box of Profil (outline card): Odhlásiť sa and, only while billing is on, Zrušiť predplatné. The two
 * deletions moved to Súkromie a údaje (components/parent/PrivacyData.tsx). `canCancel` is false while billing is
 * paused (nothing about subscriptions shows). "Pridať dieťa" is a row of the child card.
 */
export function ProfileAccount({ canCancel, childId }: { canCancel: boolean; childId: string }) {
  const t = useTranslations("evParent.profile");
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [pending, startTransition] = useTransition();
  const [signing, startSigning] = useTransition();

  const childForm = () => {
    const fd = new FormData();
    fd.set("child_id", childId);
    return fd;
  };

  return (
    <>
      <Card as="section" tone="outline" className="v2-pf-card v2-pf-card--acct" aria-label={t("account")}>
        <ProfileRow icon="logout" label={t("signOut")} onClick={() => startSigning(() => signOutAction())} busy={signing} />
        {canCancel && <ProfileRow icon="clock" label={t("cancelSub")} onClick={() => setDialog("cancel")} />}
      </Card>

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
    </>
  );
}
