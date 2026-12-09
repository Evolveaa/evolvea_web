import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evAuth.reset");
  return { title: `${t("title")} · Evolvea` };
}

/**
 * The user lands here from the recovery e-mail via /auth/callback, which
 * exchanges the recovery code for a session. No session → the link was
 * expired or already consumed → offer to request a fresh one.
 */
export default async function ResetPasswordPage() {
  const t = await getTranslations("evAuth.reset");
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="ap-state-view">
        <h1 className="ap-title1">{t("expiredTitle")}</h1>
        <p className="ap-sec">{t("expiredLead")}</p>
        <Link href="/forgot-password" className="ap-btn ap-btn--wide">
          {t("goForgot")}
        </Link>
        <Link href="/login" className="ap-btn ap-btn--plain ap-btn--wide">
          {t("backToLogin")}
        </Link>
      </div>
    );
  }

  return <ResetPasswordForm />;
}
