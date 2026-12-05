"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Button, Sheet } from "@/components/ds";
import { Card } from "@/components/v2/Card";
import { CodeBoxes } from "@/components/v2/CodeBoxes";
import { V2Icon } from "@/components/v2/V2Icon";
import { connectTherapistAction, type ConnectError } from "@/lib/parent/profile-actions";
import { codeComplete } from "@/lib/parent/code";

type Step = "form" | "done";
/** non-production preview of the sheet states (`?sheet=` on the Profil page): never calls the database */
export type ConnectPreview = "open" | "error" | "done";

/**
 * The therapist block of Profil. A speech therapist is optional: without one this is ONE quiet card — "Spolupracujete
 * s logopédom? Prepojte sa kódom" — that opens a sheet with the shared eight code boxes (components/v2/CodeBoxes). With one, `children` is the therapist
 * card (rendered by the server). The sheet lives HERE, above both states, so the success moment survives the page
 * re-rendering with the therapist card behind it.
 */
export function ProfileConnect({
  childId,
  childName,
  connected,
  preview,
}: {
  childId: string;
  childName: string;
  /** the therapist card (server-rendered); null while no therapist is linked */
  connected: ReactNode | null;
  preview?: ConnectPreview;
}) {
  const t = useTranslations("evParent.profile.connect");
  const router = useRouter();
  const [open, setOpen] = useState(preview !== undefined);
  const [step, setStep] = useState<Step>(preview === "done" ? "done" : "form");
  const [code, setCode] = useState(preview === "error" ? "ABCD2345" : "");
  const [error, setError] = useState<ConnectError | null>(preview === "error" ? "invalid_code" : null);
  const [therapist, setTherapist] = useState<string | null>(preview === "done" ? "Mgr. Jana Kováčová" : null);
  const [pending, startTransition] = useTransition();
  const firstRef = useRef<HTMLInputElement | null>(null);
  const doneRef = useRef<HTMLButtonElement | null>(null);

  const close = () => {
    setOpen(false);
    // reset after the sheet has left, so it never flashes the form during its exit animation
    window.setTimeout(() => {
      setStep("form");
      setCode("");
      setError(null);
    }, 320);
    if (step === "done") router.refresh();
  };

  // the success moment moves focus to its one button (screen readers hear the title first)
  useEffect(() => {
    if (open && step === "done") doneRef.current?.focus();
  }, [open, step]);

  const onChange = (next: string) => {
    setCode(next);
    if (error) setError(null);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    if (!codeComplete(code)) {
      setError("fields");
      firstRef.current?.focus();
      return;
    }
    if (preview) {
      setError("invalid_code");
      return;
    }
    startTransition(async () => {
      try {
        const res = await connectTherapistAction(childId, code);
        if (res.ok) {
          setTherapist(res.therapist);
          setStep("done");
        } else {
          setError(res.error);
        }
      } catch {
        setError("unknown");
      }
    });
  };

  return (
    <>
      {connected ?? (
        <Card as="section" tone="flat" pad className="v2-pf-connect" aria-labelledby="pf-connect-t">
          <span className="v2-pf-connect__ic" aria-hidden="true">
            <V2Icon name="people" size="l" />
          </span>
          <div className="v2-pf-connect__txt">
            <h2 className="v2-d-s" id="pf-connect-t">
              {t("cardTitle")}
            </h2>
            <p className="v2-small">{t("cardLead")}</p>
          </div>
          <Button variant="secondary" size="small" onClick={() => setOpen(true)} className="v2-pf-connect__btn">
            {t("cardAction")}
          </Button>
        </Card>
      )}

      <Sheet
        open={open}
        onClose={close}
        title={step === "done" ? t("doneTitle") : t("sheetTitle")}
        initialFocusRef={step === "form" ? firstRef : undefined}
        footer={
          step === "done" ? (
            <Button ref={doneRef} onClick={close}>
              {t("doneAction")}
            </Button>
          ) : (
            <Button type="submit" form="pf-connect-form" busy={pending}>
              {pending ? t("submitting") : t("submit")}
            </Button>
          )
        }
      >
        {step === "done" ? (
          <div className="v2-pf-done" role="status">
            <span className="v2-pf-done__mark" aria-hidden="true">
              <V2Icon name="check" size="xl" />
            </span>
            <p className="v2-d-s">{therapist ? t("doneNamed", { name: therapist }) : t("doneTitle")}</p>
            <p className="v2-small">{t("doneLead", { child: childName })}</p>
          </div>
        ) : (
          <form id="pf-connect-form" className="v2-pf-form" onSubmit={submit} noValidate>
            <p className="v2-small">{t("lead", { child: childName })}</p>
            <CodeBoxes
              label={t("codeLabel")}
              hint={t("noCode")}
              error={error ? t(`errors.${error}`) : undefined}
              value={code}
              onChange={onChange}
              disabled={pending}
              inputRef={firstRef}
            />
          </form>
        )}
      </Sheet>
    </>
  );
}
