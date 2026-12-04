import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ds";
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
      <div className="au-card">
        <h1 className="t-large au-title">{t("expiredTitle")}</h1>
        <p className="t-body au-lead">{t("expiredLead")}</p>
        <div className="au-form">
          <Button href="/forgot-password">{t("goForgot")}</Button>
          <Button variant="text" href="/login" block className="au-extra">
            {t("backToLogin")}
          </Button>
        </div>
      </div>
    );
  }

  return <ResetPasswordForm />;
}
