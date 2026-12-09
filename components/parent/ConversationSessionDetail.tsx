import { useLocale, useTranslations } from "next-intl";
import { quote } from "@/components/conversation/text";
import { Mark } from "@/components/ios/ui";
import type { ConversationDetail } from "@/lib/conversation/types";

/**
 * The record of one finished conversation: one group, one row per question. The question on top (15 pt secondary),
 * under it the mark and the quote of the answer the parent tapped as closest (17 pt, wraps). A question without a pick
 * says "Iná odpoveď" in secondary, with no mark. `quotes[i]` is the quote of question i (the saved pick, else the
 * first example of its level: the convention of sessions saved before the pick was stored). No tallies, no jargon.
 */
export default function ConversationSessionDetail({ detail, quotes }: { detail: ConversationDetail; quotes: readonly (string | null)[] }) {
  const t = useTranslations("ev");
  const locale = useLocale();
  const contentLang = detail.lang !== locale ? detail.lang : undefined;
  return (
    <ol className="ap-group">
      {detail.answers.map((a, i) => {
        const said = a.tier ? quotes[i] : null;
        return (
          <li key={a.i} className="ap-row ap-rec-q" lang={contentLang}>
            <span className="ap-sub ap-sec" style={{ display: "block" }}>
              {i + 1}. {a.q}
            </span>
            <span className="ap-rec-a">
              {a.tier ? <Mark tier={a.tier} /> : null}
              <span className={a.tier ? "ap-body" : "ap-body ap-sec"} style={{ flex: 1, minWidth: 0, paddingRight: 0 }}>
                {a.tier && <span className="ap-vh">{t(`tier.${a.tier}.name`)}: </span>}
                {a.tier ? (said ? quote(detail.lang, said) : t(`tier.${a.tier}.short`)) : t("tier.skipped.name")}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
