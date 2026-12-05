import { useTranslations } from "next-intl";
import { V2Icon } from "./V2Icon";

/**
 * Three privacy tiles on a strong tint (SPEC §0.7, §4 Profil): "Údaje v EÚ" (globe), "Len krstné meno" (child),
 * "Vymazanie kedykoľvek" (trash), each with a one-line gloss. Privacy is visible, not buried.
 */
export function PrivacyTiles({ className }: { className?: string }) {
  const t = useTranslations("evV2.privacy");
  const items = [
    { icon: "globe", title: t("eu"), gloss: t("euGloss") },
    { icon: "child", title: t("name"), gloss: t("nameGloss") },
    { icon: "trash", title: t("delete"), gloss: t("deleteGloss") },
  ] as const;
  return (
    <section className={["v2-privacy", className].filter(Boolean).join(" ")}>
      {items.map((i) => (
        <div key={i.icon}>
          <V2Icon name={i.icon} />
          <b>{i.title}</b>
          <span>{i.gloss}</span>
        </div>
      ))}
    </section>
  );
}
