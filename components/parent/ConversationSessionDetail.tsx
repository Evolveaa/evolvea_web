import { useLocale, useTranslations } from "next-intl";
import { V2SkippedGlyph, V2TierGlyph } from "@/components/v2";
import { quote } from "@/components/conversation/text";
import type { ConversationDetail } from "@/lib/conversation/types";

/**
 * The parent's answer list of one finished conversation (Pokrok sheet, design v2): per question the mark of the model
 * answer the parent tapped as closest (filled / half / outline), the question, that answer's quote and the level in
 * the same three words as everywhere ("Silná", "Čiastočná", "Potrebuje oporu"). A skipped question has its own hollow
 * dash and "Preskočené". `quotes[i]` is the quote of question i (the saved pick, else the first example of its level:
 * the convention of sessions saved before the pick was stored). No tallies, no jargon.
 * The therapist's view is components/therapist/ConversationSessionDetail.
 */
export default function ConversationSessionDetail({ detail, quotes }: { detail: ConversationDetail; quotes: readonly (string | null)[] }) {
  const t = useTranslations("ev");
  const tt = useTranslations("evTherapist.conv");
  const locale = useLocale();
  // the question text is spoken content: mark it when it is not in the UI language
  const contentLang = detail.lang !== locale ? detail.lang : undefined;
  return (
    <ol className="v2-pg-answers" aria-label={tt("answersLabel")}>
      {detail.answers.map((a, i) => {
        const said = a.tier ? quotes[i] : null;
        return (
          <li key={a.i} className="v2-pg-answers__row">
            <span className="v2-pg-answers__mark">{a.tier ? <V2TierGlyph tier={a.tier} size={14} /> : <V2SkippedGlyph />}</span>
            <span className="v2-pg-answers__body">
              <span className="v2-pg-answers__q" lang={contentLang}>
                {a.q}
              </span>
              {said && (
                <span className="v2-pg-answers__quote" lang={contentLang}>
                  {quote(detail.lang, said)}
                </span>
              )}
              <span className="v2-pg-answers__meta">{a.tier ? t(`tier.${a.tier}.short`) : t("tier.skipped.name")}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
