import { getTranslations } from "next-intl/server";
import StateView from "@/components/StateView";

export default async function NotFound() {
  const t = await getTranslations("evAuth");
  return (
    <StateView
      icon="search"
      title={t("state.notFound.title")}
      lead={t("state.notFound.body")}
      action={{ label: t("state.home"), href: "/" }}
      appAction={{ label: t("state.toApp"), href: "/app" }}
    />
  );
}
