import { getTranslations } from "next-intl/server";
import type { MomentScene as Scene } from "@/lib/home/data";
import { q } from "./rich";

/**
 * "Telefón držíte vy. Slovo má dieťa." One real picture from the app, the parent's
 * line and a real answer of a child, and nothing is explained. All text comes from
 * the conversation content (cv-15, question 1); the bubbles are static (they fade
 * in through HomeFx's data-r, nothing loops).
 */
export default async function MomentScene({ scene, lang }: { scene: Scene; lang: string }) {
  const t = await getTranslations("evHome");
  return (
    <figure className="hm-scene" data-r="1">
      <div className="hm-scene-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={scene.picture.src} alt={scene.picture.alt} width={800} height={600} loading="lazy" decoding="async" />
      </div>
      <p className="hm-bub hm-bub-you hm-serif" lang={lang} data-r="0">
        <small>{t("moment.you")}</small>
        {scene.question}
      </p>
      <p className="hm-bub hm-bub-kid hm-serif" lang={lang} data-r="2">
        <small>{t("moment.child")}</small>
        {q(lang, scene.answer)}
      </p>
      <figcaption>{t("moment.note")}</figcaption>
    </figure>
  );
}
