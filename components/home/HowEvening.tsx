import { getTranslations } from "next-intl/server";
import type { EveningScreens } from "@/lib/home/data";
import { q } from "./rich";
import StepsList from "./StepsList";

/**
 * "How an evening looks": four steps, each one short line and a small drawing of
 * the app screen at that moment. The screens show one real question of a story
 * (lib/home/data eveningScreens); they are pictures, so screen readers get the
 * step text only. The last screen shows the line to say and, faintly, the next
 * question coming up.
 */
export default async function HowEvening({ ev, lang }: { ev: EveningScreens; lang: string }) {
  const t = await getTranslations("evHome");
  const pct = `${Math.round((ev.progress.n / ev.progress.total) * 100)}%`;
  const next = ev.next;
  const nextPct = `${Math.round(((ev.progress.n + 1) / ev.progress.total) * 100)}%`;
  return (
    <section id="vecer" className="hm-sec hm-wrap" aria-labelledby="vecer-h">
      <p className="hm-k" data-r="0">{t("how.kicker")}</p>
      <h2 className="hm-h2" id="vecer-h" data-r="1">{t("how.h2")}</h2>
      <StepsList labelledBy="vecer-h">
        <li className="hm-stp" data-r="0">
          <span className="hm-stp-n" aria-hidden="true">01</span>
          <h3>{t("how.s1t")}</h3>
          <p>{t("how.s1b")}</p>
          <div className="hm-scr" aria-hidden="true">
            <p className="hm-scr-top">{t("how.s1screen")}</p>
            <p className="hm-serif hm-scr-story" lang={lang}>{ev.story}</p>
            <span className="hm-fade" />
          </div>
        </li>
        <li className="hm-stp" data-r="1">
          <span className="hm-stp-n" aria-hidden="true">02</span>
          <h3>{t("how.s2t")}</h3>
          <p>{t("how.s2b")}</p>
          <div className="hm-scr" aria-hidden="true">
            <div className="hm-scr-top">
              <span>{t("how.progress", { n: ev.progress.n, total: ev.progress.total })}</span>
              <span className="hm-bar"><i style={{ width: pct }} /></span>
            </div>
            <p className="hm-serif hm-scr-q" lang={lang}>{ev.question}</p>
            <p className="hm-purp">
              {t("how.purposeLabel")} <b lang={lang}>{ev.purpose}</b>
            </p>
          </div>
        </li>
        <li className="hm-stp" data-r="2">
          <span className="hm-stp-n" aria-hidden="true">03</span>
          <h3>{t("how.s3t")}</h3>
          <p>{t("how.s3b")}</p>
          <div className="hm-scr" aria-hidden="true">
            <p className="hm-ansl" lang={lang}>{q(lang, ev.answer)}</p>
            <div className="hm-trow"><i className="hm-glyph hm-strong" />{t("common.strong")}</div>
            <div className="hm-trow hm-sel"><i className="hm-glyph hm-partial" />{t("common.partial")}</div>
            <div className="hm-trow"><i className="hm-glyph hm-needs" />{t("common.needs")}</div>
          </div>
        </li>
        <li className="hm-stp" data-r="3">
          <span className="hm-stp-n" aria-hidden="true">04</span>
          <h3>{t("how.s4t")}</h3>
          <p>{t("how.s4b")}</p>
          <div className="hm-scr" aria-hidden="true">
            <p className="hm-serif hm-saybox" lang={lang}>{q(lang, ev.say)}</p>
            {next ? (
              <div className="hm-scr-next">
                <div className="hm-scr-top">
                  <span>{t("how.progress", { n: ev.progress.n + 1, total: ev.progress.total })}</span>
                  <span className="hm-bar"><i style={{ width: nextPct }} /></span>
                </div>
                <p className="hm-serif hm-scr-q" lang={lang}>{next}</p>
                <span className="hm-fade" />
              </div>
            ) : null}
          </div>
        </li>
      </StepsList>
    </section>
  );
}
