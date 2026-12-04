import { useLocale, useTranslations } from "next-intl";
import "@/styles/ds/screens/review.css";
import { TierGlyph } from "@/components/ds";
import type { ConversationDetail } from "@/lib/conversation/types";

/**
 * DESIGN-WEB §2.19 conversation answer list: rows `18px 1fr` — a 14px tier
 * glyph, the question (14/20), a `foot` line "{question type} · {tier}" plus
 * "· rodič vybral príklad" ("· vybrali ste príklad" for the parent) when an example was picked, and the picked example in
 * `quote` (Fraunces). Unanswered questions carry no glyph and read "Bez záznamu".
 * Used by the therapist's family detail and by the parent's Pokrok sheet.
 */
export default function ConversationSessionDetail({
  detail,
  viewer = "therapist",
}: {
  detail: ConversationDetail;
  viewer?: "parent" | "therapist";
}) {
  const t = useTranslations("ev");
  const tt = useTranslations("evTherapist.conv");
  const locale = useLocale();
  // the question text is spoken content: mark it when it is not in the UI language
  const contentLang = detail.lang !== locale ? detail.lang : undefined;

  return (
    <ol className="tp-answers" aria-label={tt("answersLabel")}>
      {detail.answers.map((a) => (
        <li key={a.i} className="tp-answers__row">
          <span className="tp-answers__mark">{a.tier ? <TierGlyph tier={a.tier} size={14} /> : null}</span>
          <span className="tp-answers__body">
            <span className="tp-answers__q" lang={contentLang}>
              {a.q}
            </span>
            <span className="tp-answers__meta">
              {t(`qtype.${a.type}.name`)}
              {" · "}
              {a.tier ? t(`tier.${a.tier}.name`) : t("tier.none.name")}
              {a.ex !== undefined && a.quote ? ` · ${tt(viewer === "parent" ? "pickedExampleParent" : "pickedExample")}` : ""}
            </span>
            {a.ex !== undefined && a.quote && (
              <span className="tp-answers__quote t-quote" lang={contentLang}>
                „{a.quote}“
              </span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}
