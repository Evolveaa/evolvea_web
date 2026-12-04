"use client";

import { useActionState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { BottomDock, Button, EmptyState, FieldError, Note, TextField } from "@/components/ds";
import { activateSubscriptionAction, type CheckoutState } from "@/lib/parent/actions";

/**
 * Mock payment gateway (DESIGN-WEB §3.7, mockup k). Clearly labelled as a test:
 * the card fields are decorative (read-only, never submitted), nothing is
 * charged; the action only flips the subscription to `active`. `children` is
 * the server-rendered header and plan summary above the fields.
 */
export default function CheckoutForm({
  childId,
  active,
  back,
  children,
}: {
  childId: string;
  /** the subscription is already active (no form) */
  active: boolean;
  /** back link shown above the done states */
  back: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations("evParent.checkout");
  const [state, action, pending] = useActionState<CheckoutState, FormData>(activateSubscriptionAction, null);

  // after a successful payment the server re-renders this page as "active"; the
  // component stays mounted, so the success message wins over "already active"
  if (state?.ok || active) {
    return (
      <div className="l-screen pay-done" role={state?.ok ? "status" : undefined}>
        <div className="l-column pay__main">{back}</div>
        <EmptyState
          icon="check-circle"
          level={1}
          title={state?.ok ? t("successTitle") : t("activeTitle")}
          body={state?.ok ? t("successBody") : t("activeBody")}
          action={{ label: t("toExercises"), href: "/app" }}
        />
      </div>
    );
  }

  return (
    <form action={action} className="l-screen pay">
      <input type="hidden" name="child_id" value={childId} />
      <div className="l-column pay__main">
        {children}
        <Note icon="info" className="pay-test" id="pay-test-note">
          {t("testNote")}
        </Note>
        <div className="pay-fields">
          <TextField
            label={t("cardNumber")}
            id="cc-number"
            inputMode="numeric"
            autoComplete="off"
            readOnly
            placeholder="4242 4242 4242 4242"
            aria-describedby="pay-test-note"
            className="pay-input"
          />
          <TextField
            label={t("cardExpiry")}
            id="cc-exp"
            autoComplete="off"
            readOnly
            placeholder={t("cardExpiryPlaceholder")}
            aria-describedby="pay-test-note"
            className="pay-input"
            fieldClassName="pay-half"
          />
        </div>
        {state?.error && <FieldError className="pay-error">{t("payError")}</FieldError>}
      </div>
      <BottomDock inlineOnDesktop className="pay-dock">
        <Button type="submit" busy={pending}>
          {pending ? t("paying") : t("pay")}
        </Button>
        <p className="t-foot t-soft t-center pay-cancel">{t("cancelAnytime")}</p>
      </BottomDock>
    </form>
  );
}
