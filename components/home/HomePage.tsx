import Link from "next/link";
import { getTranslations } from "next-intl/server";
import "@/styles/home.css";
import { homeFontVariables } from "./fonts";
import type { HomeData } from "@/lib/home/load";
import { showCount } from "@/lib/home/data";
import HomeFx from "./HomeFx";
import HomeLang from "./HomeLang";
import LiveCard from "./LiveCard";
import MomentScene from "./MomentScene";
import AreaCards from "./AreaCards";
import { ArrowUR } from "./SourceCards";
import HowEvening from "./HowEvening";
import WhyItWorks from "./WhyItWorks";
import WaitlistCard from "./WaitlistCard";
import WaitlistProvider from "./WaitlistProvider";
import WaitlistPill from "./WaitlistPill";
import { HeroOrb, NightOrb } from "./Orbs";

const ICON = "/home/icon.svg";

/**
 * "/" for parents (design/home-b2c/TEASER.md): a short, strong teaser — hero,
 * moment, five areas, then the two pictures of how an evening looks and why it
 * works (with the research behind it), and the closing. Server component: copy
 * from the evHome messages, content (counts, ages, real questions, sources) from
 * HomeData. Interactive parts are small client islands; the two waiting-list cards
 * share state through WaitlistProvider.
 */
export default async function HomePage({ data, count }: { data: HomeData; count: number | null }) {
  const t = await getTranslations("evHome");
  const { lang, lo, hi, total, areaCount } = data;

  const ctx = {
    total,
    areaCount,
    count: showCount(count) ? count : null,
  };

  return (
    <div className={`hm ${homeFontVariables}`}>
      <HomeFx />
      <WaitlistProvider ctx={ctx}>
        <header className="hm-hdr hm-wrap">
          <Link className="hm-brand" href="/" aria-label={t("hdr.brandLabel")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ICON} alt="" width={30} height={30} />
            <span>Evolvea</span>
          </Link>
          <nav className="hm-nav" aria-label={t("hdr.navLabel")}>
            <Link className="hm-slpl" href="/pre-logopedov" aria-label={t("hdr.slpAria")}>
              {t("hdr.slp")}
              <ArrowUR />
            </Link>
            <span className="hm-hdiv hm-mh" aria-hidden="true" />
            <WaitlistPill cta={t("hdr.cta")} ok={t("hdr.ctaOk")} />
          </nav>
        </header>

        <main>
          {/* ============ 19:30 · HERO ============ */}
          <section id="top" className="hm-hero hm-wrap">
            <HeroOrb />
            <div className="hm-hero-grid">
              <div className="hm-hero-l">
                <p className="hm-k" data-r="0">
                  <span className="hm-t">19:30</span>
                  <span>{t("hero.kicker", { lo, hi })}</span>
                </p>
                <h1 className="hm-h1">
                  <span className="hm-ln"><span data-line>{t("hero.h1a")}</span></span>
                  <span className="hm-ln"><span data-line>{t("hero.h1b")}</span></span>
                  <span className="hm-ln"><span data-line><em>{t("hero.h1c")}</em></span></span>
                </h1>
                {/* two sentences: the second (the punchline) starts its own line, never cut in half */}
                <p className="hm-hero-lead" data-r="1">
                  {t("hero.lead")
                    .split(/(?<=[.!?])\s+/)
                    .map((s, i) => (
                      <span key={i}>{i ? ` ${s}` : s}</span>
                    ))}
                </p>
                <WaitlistCard placement="hero" showCount />
              </div>
              <div className="hm-hero-r" data-r="3">
                <LiveCard exchanges={data.live} age={data.liveAge} lang={lang} />
              </div>
            </div>
          </section>

          {/* ============ MOMENT · the phone is yours, the word is the child's ============ */}
          <section id="chvila" className="hm-sec hm-moment hm-wrap">
            <div className="hm-moment-grid">
              <div>
                <h2 className="hm-h2 hm-h2-xl" data-r="0">
                  <span>{t("moment.h2a")}</span>
                  <span className="hm-acc">{t("moment.h2b")}</span>
                </h2>
                <p className="hm-lead" data-r="1">{t("moment.line")}</p>
              </div>
              <MomentScene scene={data.moment} lang={lang} />
            </div>
          </section>

          {/* ============ FIVE WORLDS ============ */}
          <section id="svety" className="hm-sec hm-wrap" aria-labelledby="svety-h">
            <div className="hm-worlds-top" data-r="0">
              <div className="hm-bignum" aria-hidden="true"><span data-count={total}>{total}</span></div>
              <div>
                <h2 className="hm-worlds-h" id="svety-h">
                  <span className="hm-sr">{total} </span>
                  {t("worlds.line", { areas: areaCount })}
                </h2>
                <p className="hm-worlds-l2">{t("worlds.line2")}</p>
              </div>
            </div>
            <AreaCards areas={data.areas} art={data.art} lang={lang} />
          </section>

          {/* ============ HOW AN EVENING LOOKS ============ */}
          <HowEvening ev={data.evening} lang={lang} />

          {/* ============ WHY IT WORKS · the research ============ */}
          <WhyItWorks why={data.sources.why} all={data.sources.all} />
        </main>

        {/* ============ 20:00 · CLOSING INVITATION ============ */}
        <section id="pozvanka" className="hm-night" aria-labelledby="noc-h">
          <NightOrb />
          <div className="hm-wrap hm-night-in">
            <div>
              <p className="hm-k" data-r="0"><span className="hm-t">{t("close.time")}</span>{t("close.kicker")}</p>
              <h2 className="hm-big" id="noc-h" data-r="1">{t("close.h2a")}<em>{t("close.h2b")}</em></h2>
            </div>
            <WaitlistCard placement="closing" />
          </div>
          <footer>
            <div className="hm-wrap hm-foot">
              <span><strong>Evolvea</strong> · {t("foot.tagline")}<span className="hm-foot-plat">{t("foot.platforms")}</span></span>
              <span className="hm-l">
                <Link href="/pre-logopedov" aria-label={t("hdr.slpAria")}>
                  {t("hdr.slp")}
                  <ArrowUR />
                </Link>
                <Link href="/sukromie">{t("foot.privacy")}</Link>
                <Link href="/login">{t("hdr.login")}</Link>
                <a href="mailto:info@evolvea.sk">info@evolvea.sk</a>
              </span>
              <span className="hm-foot-r"><HomeLang /> {t("foot.copy")}</span>
              <span className="hm-foot-data">{t("foot.data")}</span>
              <span className="hm-disc2">{data.disclaimer}</span>
            </div>
          </footer>
        </section>
      </WaitlistProvider>
    </div>
  );
}
