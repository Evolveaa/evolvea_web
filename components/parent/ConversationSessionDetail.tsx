import { useLocale, useTranslations } from "next-intl";
import { V2TierGlyph } from "@/components/v2";
import type { ConversationDetail } from "@/lib/conversation/types";

/**
 * The parent's answer list of one finished conversation (Pokrok sheet, design v2): per question a tier glyph, the
 * question, the tier name (plus "vybrali ste príklad" when the parent picked one) and that example's quote.
 * Unanswered questions carry no glyph and read "Bez záznamu". No tallies, no question-type jargon. The therapist's
 * view is components/therapist/ConversationSessionDetail.
 */
export default function ConversationSessionDetail({ detail }: { detail: ConversationDetail }) {
  const t = useTranslations("ev");
  const tt = useTranslations("evTherapist.conv");
  const locale = useLocale();
  // the question text is spoken content: mark it when it is not in the UI language
  const contentLang = detail.lang !== locale ? detail.lang : undefined;
  return (
    <ol className="v2-pg-answers" aria-label={tt("answersLabel")}>
      {detail.answers.map((a) => {
        const picked = a.ex !== undefined && !!a.quote;
        return (
          <li key={a.i} className="v2-pg-answers__row">
            <span className="v2-pg-answers__mark">{a.tier ? <V2TierGlyph tier={a.tier} size={14} /> : null}</span>
            <span className="v2-pg-answers__body">
              <span className="v2-pg-answers__q" lang={contentLang}>
                {a.q}
              </span>
              <span className="v2-pg-answers__meta">
                {a.tier ? t(`tier.${a.tier}.name`) : t("tier.none.name")}
                {picked ? ` · ${tt("pickedExampleParent")}` : ""}
              </span>
              {picked && (
                <span className="v2-pg-answers__quote" lang={contentLang}>
                  „{a.quote}“
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
