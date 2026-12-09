"use client";

import { useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { AuthField, FieldFoot } from "@/components/ios/auth";
import { Ic } from "@/components/ios/ui";
import { joinWaitlist } from "@/lib/waitlist/actions";
import { buildJoinInput, isValidEmail, normalizeEmail, type JoinResult } from "@/lib/waitlist/core";

/**
 * /register while parent sign-up is closed (lib/signup.ts): the e-mail goes to the same waiting list as the homepage
 * form (`joinWaitlist`, placement "register"). Success is its own screen: a green check, "Ste na zozname".
 */
export default function ParentWaitlistPanel() {
  const t = useTranslations("evAuth");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const value = normalizeEmail(email);
    if (!isValidEmail(value)) {
      setError(t("register.waitInvalid"));
      return;
    }
    const hp = String(new FormData(e.currentTarget).get("website") ?? "");
    setError(null);
    start(async () => {
      let res: JoinResult;
      try {
        res = await joinWaitlist(buildJoinInput({ email: value, hp, ref: null, source: {}, placement: "register" }));
      } catch {
        res = { error: "unknown" };
      }
      if ("error" in res) setError(res.error === "invalid" ? t("register.waitInvalid") : res.error === "rate" ? t("errors.rate_limit") : t("errors.unknown"));
      else setDone(true);
    });
  };

  if (done) {
    return (
      <div className="ap-state-view" role="status">
        <span className="ap-disc ap-disc--done">
          <Ic.check size={34} strokeWidth={3} />
        </span>
        <h1 className="ap-title1">{t("register.waitDone")}</h1>
        <p className="ap-sec">{t("register.waitDoneLead")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="ap-group">
        <AuthField id="email" name="email" type="email" label={t("register.email")} placeholder={t("login.emailHint")} autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} error={!!error} required />
      </div>
      {/* honeypot: people leave it empty */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />
      {error ? <FieldFoot>{error}</FieldFoot> : <p className="ap-gf">{t("trust")}.</p>}
      <p className="ap-gf" style={{ paddingTop: 0 }}>
        <Link href="/sukromie" prefetch={false} className="ap-link-inline">
          {t("register.waitPrivacy")}
        </Link>
      </p>
      <div className="ap-sp-s" />
      <button type="submit" className="ap-btn" disabled={pending}>
        {pending ? t("register.waitSubmitting") : t("register.waitSubmit")}
      </button>
    </form>
  );
}
