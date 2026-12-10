import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Ic } from "@/components/ios/ui";

export default async function AppNotFound() {
  const t = await getTranslations("evAuth");
  return (
    <div className="ap-page ap-page--tabs">
      <div className="ap-empty">
        <Ic.search size={48} />
        <h2 className="ap-title3">{t("state.notFound.title")}</h2>
        <Link href="/app" className="ap-btn">
          {t("state.toApp")}
        </Link>
      </div>
    </div>
  );
}
