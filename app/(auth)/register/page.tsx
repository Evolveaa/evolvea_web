import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import RegisterForm from "@/components/auth/RegisterForm";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evAuth.register");
  return { title: `${t("title")} · Evolvea` };
}

export default function RegisterPage() {
  return <RegisterForm />;
}
