import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import RegisterForm from "@/components/auth/RegisterForm";
import { PARENT_SIGNUP_OPEN } from "@/lib/signup";
import { THERAPIST_ENABLED } from "@/lib/therapist";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evAuth.register");
  return { title: `${t("title")} · Evolvea` };
}

export default function RegisterPage() {
  return <RegisterForm parentSignupOpen={PARENT_SIGNUP_OPEN} therapistEnabled={THERAPIST_ENABLED} />;
}
