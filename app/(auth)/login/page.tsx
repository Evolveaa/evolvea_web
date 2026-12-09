import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import LoginForm from "@/components/auth/LoginForm";
import { PARENT_SIGNUP_OPEN } from "@/lib/signup";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evAuth.login");
  return { title: `${t("title")} · Evolvea` };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; confirm?: string }>;
}) {
  const { next, error, confirm } = await searchParams;
  return (
    <LoginForm
      next={next}
      calloutError={error === "auth_callback"}
      confirmNotice={confirm === "1"}
      signupOpen={PARENT_SIGNUP_OPEN}
    />
  );
}
