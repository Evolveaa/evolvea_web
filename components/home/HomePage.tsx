import Link from "next/link";
import { getTranslations } from "next-intl/server";
import "@/styles/home.css";
import { homeFontVariables } from "./fonts";
import type { HomeData } from "@/lib/home/load";
import { showCount } from "@/lib/home/data";
import HomeFx from "./HomeFx";
import { md, q, withMail } from "./rich";
import HomeLang from "./HomeLang";
import AreasGrid from "./AreasGrid";
import LiveCard from "./LiveCard";
import StepsList from "./StepsList";
import TryCard from "./TryCard";
import Week168 from "./Week168";
import WaitlistCard from "./WaitlistCard";
import WaitlistProvider from "./WaitlistProvider";
import { HeroOrb, NightOrb } from "./Orbs";
import { Cycle, Elkonin, Scale, Scaffold, StoryArc } from "./ResearchArt";

const ICON = "/home/icon.svg";
const HOURS_IN_WEEK = 24 * 7;
const EVENINGS = 7;

const Check = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
    <path d="m2.5 7.4 3 3 6-6.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Plus = () => (
  <svg width="12" height="12" viewBox="0 0 12 12">
    <path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);
const ArrowR = ({ s = 16 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Av = () => (
  <span className="hm-av">
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="10" r="4.2" fill="#fbfaf6" />
      <path d="M4.8 21.5c.6-4 3.5-6 7.2-6s6.6 2 7.2 6Z" fill="#fbfaf6" />
    </svg>
  </span>
);

/**
 * "/" for parents (design/home-b2c). Server component: copy from the evHome
 * messages, content (conversation counts, ages, real questions) from HomeData.
 * Interactive parts are small client islands; the two waiting-list cards share
 * state through WaitlistProvider.
 */
export default async function HomePage({ data, count }: { data: HomeData; count: number | null }) {
  const t = await getTranslations("evHome");
  const { lang, lo, hi, total, areaCount } = data;
  const ev = data.evening;
  const tc = data.tryCard;
  const ageProfile = data.liveAge;
  const areaName = t(`talks.${tc.area}`);

  const faq: { q: string; a: string }[] = [
    { q: t("faq.q1"), a: t("faq.a1") },
    { q: t("faq.q2"), a: t("faq.a2") },
    { q: t("faq.q3"), a: t("faq.a3") },
    { q: t("faq.q4"), a: data.privacy },
    { q: t("faq.q5"), a: t("faq.a5") },
    { q: t("faq.q6"), a: t("faq.a6") },
  ];

  const ctx = {
    ageRanges: data.catalog.map((c) => ({ ageMin: c.ageMin, ageMax: c.ageMax })),
    ageOptions: data.ages,
    total,
    areaCount,
    count: showCount(count) ? count : null,
  };

  return (
    <div className={`hm ${homeFontVariables}`}>
      <HomeFx />
      <header className="hm-hdr hm-wrap">
        <Link className="hm-brand" href="/" aria-label={t("hdr.brandLabel")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ICON} alt="" width={30} height={30} />
          <span>Evolvea</span>
        </Link>
        <nav className="hm-nav" aria-label={t("hdr.navLabel")}>
          <a className="hm-mh" href="#vecer">{t("hdr.evening")}</a>
          <a className="hm-mh" href="#oblasti">{t("hdr.talks")}</a>
          <a className="hm-mh" href="#vyskum">{t("hdr.research")}</a>
          <Link className="hm-slpl" href="/pre-logopedov">{t("hdr.slp")}</Link>
          <Link className="hm-in" href="/login">{t("hdr.login")}</Link>
          <a className="hm-pill hm-mh hm-lift" href="#zoznam" data-jump>
            <i aria-hidden="true" />
            {t("hdr.cta")}
          </a>
        </nav>
      </header>

      <WaitlistProvider ctx={ctx}>
        <main>
          {/* ============ 19:30 · HERO ============ */}
          <section id="top" className="hm-hero hm-wrap">
            <HeroOrb />
            <div className="hm-hero-grid">
              <div className="hm-hero-l">
                <p className="hm-k" data-r="0">
                  <span className="hm-t">19:30</span>
                  <span>
                    {t("hero.kickerShort")}
                    <span className="hm-kx">{t("hero.kickerLong", { lo, hi })}</span>
                  </span>
                </p>
                <h1 className="hm-h1">
                  <span className="hm-ln"><span data-line>{t("hero.h1a")}</span></span>
                  <span className="hm-ln"><span data-line>{t("hero.h1b")}</span></span>
                  <span className="hm-ln"><span data-line><em>{t("hero.h1c")}</em></span></span>
                </h1>
                <p className="hm-hero-lead" data-r="1">{t("hero.lead")}</p>
                <ul className="hm-checks" data-r="2">
                  {(["c1", "c2", "c3"] as const).map((k) => (
                    <li key={k}>
                      <Check />
                      {t(`hero.${k}`)}
                    </li>
                  ))}
                </ul>
                <WaitlistCard placement="hero" showCount />
              </div>
              <div className="hm-hero-r" data-r="3">
                <LiveCard exchanges={data.live} age={ageProfile} lang={lang} />
              </div>
            </div>
          </section>

          {/* ============ 19:30–19:45 · HOW AN EVENING LOOKS ============ */}
          <section id="vecer" className="hm-sec hm-wrap">
            <div className="hm-steps-head">
              <div>
                <p className="hm-k" data-r="0"><span className="hm-t">{t("evening.range")}</span>{t("evening.kicker")}</p>
                <h2 className="hm-h2" data-r="1" style={{ maxWidth: "17ch" }}>{t("evening.h2")}</h2>
              </div>
              <span className="hm-swipe-hint" aria-hidden="true">{t("evening.swipe")} <ArrowR /></span>
            </div>
            <StepsList>
              <li className="hm-stp" data-r="0">
                <div className="hm-stp-n"><b>01</b><span>{t("evening.time1")}</span></div>
                <h3>{t("evening.s1t")}</h3>
                <p>{t("evening.s1b")}</p>
                <div className="hm-scr" aria-hidden="true">
                  <div className="hm-scr-top"><span>{t("evening.s1screen")}</span></div>
                  <p className="hm-serif" lang={lang}>{ev.stimulus}</p>
                  <span className="hm-fade" />
                </div>
              </li>
              <li className="hm-stp" data-r="1">
                <div className="hm-stp-n"><b>02</b><span>{t("evening.time2")}</span></div>
                <h3>{t("evening.s2t")}</h3>
                <p>{t("evening.s2b")}</p>
                <div className="hm-scr" aria-hidden="true">
                  <div className="hm-scr-top">
                    <span>{t("evening.s2progress", { n: ev.progress.n, total: ev.progress.total })}</span>
                    <span className="hm-bar"><i style={{ width: `${(ev.progress.n / ev.progress.total) * 100}%` }} /></span>
                  </div>
                  <span className="hm-tchip">{t("evening.s2chip")}</span>
                  <p className="hm-serif" lang={lang} style={{ fontSize: 18, lineHeight: 1.3 }}>{ev.question}</p>
                  <p className="hm-purp">{md(t("evening.s2purpose", { purpose: ev.purpose }))}</p>
                </div>
              </li>
              <li className="hm-stp" data-r="2">
                <div className="hm-stp-n"><b>03</b><span>{t("evening.time3")}</span></div>
                <h3>{t("evening.s3t")}</h3>
                <p>{t("evening.s3b")}</p>
                <div className="hm-scr" aria-hidden="true">
                  <p className="hm-ansl" lang={lang}>{q(lang, ev.childAnswer)}</p>
                  <div className="hm-trow"><i className="hm-glyph hm-strong" />{t("common.strong")}</div>
                  <div className="hm-trow hm-sel"><i className="hm-glyph hm-partial" />{t("common.partial")}</div>
                  <div className="hm-trow"><i className="hm-glyph hm-needs" />{t("common.needs")}</div>
                </div>
              </li>
              <li className="hm-stp" data-r="3">
                <div className="hm-stp-n"><b>04</b><span>{t("evening.time4")}</span></div>
                <h3>{t("evening.s4t")}</h3>
                <p>{t("evening.s4b")}</p>
                <div className="hm-scr" aria-hidden="true">
                  <div className="hm-saybox">
                    <p className="hm-lk">{t("common.sayLabel")}</p>
                    <p className="hm-serif" lang={lang}>{q(lang, ev.sayNext)}</p>
                  </div>
                  <p className="hm-purp" style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M13.5 8A5.5 5.5 0 1 1 11 3.4" />
                      <path d="M11.5 1v3h-3" />
                    </svg>
                    {t("evening.s4next")}
                  </p>
                </div>
              </li>
            </StepsList>
            <div className="hm-steps-end" data-r="0">
              <div>
                <span className="hm-moon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24"><path d="M15.5 3.8A8.5 8.5 0 1 0 20.2 15 7 7 0 0 1 15.5 3.8Z" fill="#F4C25A" /></svg>
                </span>
                <span><b>{t("evening.doneT")}</b> {t("evening.doneB")}</span>
              </div>
              <div>
                <svg width="40" height="40" viewBox="0 0 44 44" aria-hidden="true" style={{ flex: "none" }}>
                  <rect x="13" y="5" width="18" height="34" rx="4" fill="none" stroke="#23407A" strokeWidth="1.6" />
                  <path d="M19.5 9h5" stroke="#23407A" strokeWidth="1.6" strokeLinecap="round" />
                  <circle cx="35" cy="12" r="5" fill="#F4C25A" />
                </svg>
                <span><b>{t("evening.phoneT")}</b> {t("evening.phoneB")}</span>
              </div>
            </div>
          </section>

          {/* ============ 19:36 · TRY IT ============ */}
          <section id="ukazka" className="hm-lit-room">
            <div className="hm-wrap hm-demo-grid">
              <div>
                <p className="hm-k" data-r="0"><span className="hm-t">{t("try.time")}</span>{t("try.kicker")}</p>
                <h2 className="hm-h2" data-r="1" style={{ maxWidth: "15ch" }}>{t("try.h2")}</h2>
                <p className="hm-lead" data-r="2">{t("try.lead")}</p>
                <ul className="hm-legend" data-r="3">
                  <li><span className="hm-glyph hm-strong" /><div><b>{t("common.strong")}</b> <span>· {t("try.legendStrong")}</span></div></li>
                  <li><span className="hm-glyph hm-partial" /><div><b>{t("common.partial")}</b> <span>· {t("try.legendPartial")}</span></div></li>
                  <li><span className="hm-glyph hm-needs" /><div><b>{t("common.needs")}</b> <span>· {t("try.legendNeeds")}</span></div></li>
                </ul>
                <p className="hm-principle" data-r="4">{t("try.principle")}</p>
              </div>
              <div data-r="1">
                <TryCard card={tc} age={ageProfile} lang={lang} areaName={areaName} />
              </div>
            </div>
          </section>

          {/* ============ 19:45 · CONVERSATIONS ============ */}
          <section id="oblasti" className="hm-sec hm-wrap">
            <p className="hm-k" data-r="0"><span className="hm-t">{t("talks.time")}</span>{t("talks.kicker")}</p>
            <h2 className="hm-h2" data-r="1" style={{ maxWidth: "17ch" }}>{t("talks.h2", { n: total, areas: areaCount })}</h2>
            <AreasGrid catalog={data.catalog} areas={data.areas} ages={data.ages} lo={lo} hi={hi} art={data.art} lang={lang} />
          </section>

          {/* ============ 19:50 · WHY IT WORKS ============ */}
          <section id="vyskum" className="hm-sec hm-wrap">
            <p className="hm-k" data-r="0"><span className="hm-t">{t("res.time")}</span>{t("res.kicker")}</p>
            <h2 className="hm-h2" data-r="1" style={{ maxWidth: "19ch" }}>{t("res.h2")}</h2>
            <div className="hm-why-grid">
              <article className="hm-pl hm-feat" data-r="0">
                <div>
                  <p className="hm-k" style={{ fontSize: "11.5px" }}>{t("res.p1k")}</p>
                  <h3 style={{ marginTop: 14 }}>{t("res.p1t")}</h3>
                  <p style={{ marginTop: 12, maxWidth: "46ch" }}>{t("res.p1b")}</p>
                  <div className="hm-src" style={{ marginTop: 16 }}>
                    <span>{t("res.p1s1")}</span><span>{t("res.p1s2")}</span><span>{t("res.p1s3")}</span>
                  </div>
                </div>
                <div className="hm-viz"><Cycle /></div>
              </article>
              <article className="hm-pl" data-r="0">
                <div className="hm-viz"><StoryArc /></div>
                <h3>{t("res.p2t")}</h3>
                <p>{t("res.p2b")}</p>
                <div className="hm-src"><span>{t("res.p2s1")}</span></div>
              </article>
              <article className="hm-pl" data-r="1">
                <div className="hm-viz"><Scaffold /></div>
                <h3>{t("res.p3t")}</h3>
                <p>{t("res.p3b")}</p>
                <div className="hm-src"><span>{t("res.p3s1")}</span><span>{t("res.p3s2")}</span></div>
              </article>
              <article className="hm-pl" data-r="2">
                <div className="hm-viz"><Scale /></div>
                <h3>{t("res.p4t")}</h3>
                <p>{t("res.p4b")}</p>
                <div className="hm-src"><span>{t("res.p4s1")}</span><span>{t("res.p4s2")}</span><span>{t("res.p4s3")}</span></div>
              </article>
              <article className="hm-pl" data-r="3">
                <div className="hm-viz"><Elkonin /></div>
                <h3>{t("res.p5t")}</h3>
                <p>{t("res.p5b")}</p>
                <div className="hm-src"><span>{t("res.p5s1")}</span><span>{t("res.p5s2")}</span></div>
              </article>
            </div>
            <details className="hm-refs" data-r="0">
              <summary>
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                {t("res.refs", { n: data.references.length })}
              </summary>
              <ol>
                {data.references.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ol>
            </details>
            <p className="hm-disc" data-r="0">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#23407A" strokeWidth="1.5" aria-hidden="true">
                <circle cx="10" cy="10" r="8" />
                <path d="M10 9v5" strokeLinecap="round" />
                <circle cx="10" cy="6.2" r=".6" fill="#23407A" />
              </svg>
              <span>{data.disclaimer}</span>
            </p>
          </section>

          {/* ============ WEEK · 168 ============ */}
          <section className="hm-sec hm-wrap" aria-labelledby="wk-h">
            <div className="hm-wk">
              <div data-r="0">
                <div className="hm-big168"><span data-count={HOURS_IN_WEEK}>{HOURS_IN_WEEK}</span></div>
                <p className="hm-cap168">{t("wk.cap")}</p>
                <Week168 label={t("wk.aria")} />
                <div className="hm-lg" aria-hidden="true">
                  <span><i style={{ background: "#E9A93A" }} />{t("wk.legendEv", { n: EVENINGS })}</span>
                  <span><i style={{ background: "#D8D4C9" }} />{t("wk.legendRest")}</span>
                </div>
              </div>
              <div>
                <h2 className="hm-wk-h" id="wk-h" data-r="1">{t("wk.h2")}</h2>
                <ul className="hm-prins">
                  {([1, 2, 3] as const).map((i) => (
                    <li key={i} data-r={i - 1}>
                      <span className="hm-num">0{i}</span>
                      <div><b>{t(`wk.p${i}t`)}</b>{t(`wk.p${i}b`)}</div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* ============ WHAT YOU GET ============ */}
          <section id="pre-koho" className="hm-sec hm-wrap">
            <p className="hm-k" data-r="0"><span className="hm-t">{t("gets.time")}</span>{t("gets.kicker")}</p>
            <h2 className="hm-h2" data-r="1" style={{ maxWidth: "20ch" }}>{t("gets.h2")}</h2>
            <div className="hm-gets">
              {GETS.map((g, i) => (
                <div className="hm-get" data-r={i % 3} key={g.k}>
                  <span className="hm-ic">{g.icon}</span>
                  <div>
                    <h3>{t(`gets.${g.k}t`)}</h3>
                    <p>{g.k === "g1" ? t("gets.g1b", { lo, hi }) : t(`gets.${g.k}b`)}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link className="hm-pro" href="/pre-logopedov" data-r="0">
              <span>{t("gets.proQ")}</span> <b>{t("gets.proLink")}</b>
              <ArrowR />
            </Link>
          </section>

          {/* ============ FAQ ============ */}
          <section id="otazky" className="hm-sec hm-wrap">
            <div className="hm-faq-grid">
              <div>
                <p className="hm-k" data-r="0"><span className="hm-t">{t("faq.time")}</span>{t("faq.kicker")}</p>
                <h2 className="hm-h2" data-r="1" style={{ maxWidth: "12ch" }}>{t("faq.h2")}</h2>
              </div>
              <div className="hm-faq" data-r="1">
                {faq.map((f) => (
                  <details key={f.q}>
                    <summary>
                      {f.q}
                      <span className="hm-pm" aria-hidden="true"><Plus /></span>
                    </summary>
                    <p>{withMail(f.a)}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        </main>

        {/* ============ 20:00 · CLOSING INVITATION ============ */}
        <section id="pozvanka" className="hm-night" aria-labelledby="noc-h">
          <NightOrb />
          <div className="hm-wrap hm-night-in">
            <div>
              <p className="hm-k" data-r="0"><span className="hm-t">{t("close.time")}</span>{t("close.kicker")}</p>
              <h2 className="hm-big" id="noc-h" data-r="1">{t("close.h2a")}<em>{t("close.h2b")}</em></h2>
              <p className="hm-lead" data-r="2">{t("close.lead")}</p>
              <ul className="hm-perks">
                {PERKS.map((p, i) => (
                  <li data-r={i} key={p.k}>
                    <span className="hm-pi">{p.icon}</span>
                    <div><b>{t(`close.${p.k}t`)}</b>{t(`close.${p.k}b`)}</div>
                  </li>
                ))}
              </ul>
            </div>
            <WaitlistCard placement="closing" />
          </div>
          <footer>
            <div className="hm-wrap hm-foot">
              <span><strong>Evolvea</strong> · {t("foot.tagline")}</span>
              <span className="hm-l">
                <Link href="/pre-logopedov">{t("hdr.slp")}</Link>
                <Link href="/login">{t("hdr.login")}</Link>
                <Link href="/sukromie">{t("foot.privacy")}</Link>
                <a href="mailto:info@evolvea.sk">info@evolvea.sk</a>
              </span>
              <span className="hm-foot-r"><HomeLang /> {t("foot.copy")}</span>
              <span className="hm-disc2">{data.disclaimer}</span>
            </div>
          </footer>
        </section>
      </WaitlistProvider>
    </div>
  );
}

const S = { fill: "none", stroke: "#23407A", strokeWidth: 1.6, strokeLinecap: "round" as const };
const GETS = [
  { k: "g1", icon: (
    <svg width="22" height="22" viewBox="0 0 22 22" {...S}><circle cx="8" cy="7" r="3" /><circle cx="15.5" cy="8.5" r="2.4" /><path d="M2.5 19c.5-3.4 2.6-5 5.5-5s5 1.6 5.5 5M13.5 14.3c2.6-.4 5.3.8 6 4.7" /></svg>
  ) },
  { k: "g2", icon: (
    <svg width="22" height="22" viewBox="0 0 22 22" {...S}><path d="M4 4.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H10l-4 3.5v-3.5H4A1.5 1.5 0 0 1 2.5 14V6A1.5 1.5 0 0 1 4 4.5Z" /><path d="M7 9.5h8M7 12h5" stroke="#E9A93A" /></svg>
  ) },
  { k: "g3", icon: (
    <svg width="22" height="22" viewBox="0 0 22 22" {...S}><rect x="6" y="2.5" width="10" height="17" rx="2.5" /><path d="M10 5h2" /></svg>
  ) },
  { k: "g4", icon: (
    <svg width="22" height="22" viewBox="0 0 22 22" {...S} strokeLinejoin="round"><path d="M9 13a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M13 9a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 10 17.7l1-1" stroke="#E9A93A" /></svg>
  ) },
  { k: "g5", icon: (
    <svg width="22" height="22" viewBox="0 0 22 22" {...S} strokeLinejoin="round"><path d="M11 2.5 4 5v5.5c0 4.2 3 7.4 7 9 4-1.6 7-4.8 7-9V5Z" /><path d="m8 11 2.2 2.2L14.5 9" stroke="#E9A93A" /></svg>
  ) },
  { k: "g6", icon: (
    <svg width="22" height="22" viewBox="0 0 22 22" {...S}><path d="M11 3.5v2M4.6 6.1l1.4 1.4M17.4 6.1 16 7.5" /><path d="M7.5 14a3.5 3.5 0 1 1 7 0c0 1.2-.6 1.8-1.2 2.5h-4.6C8.1 15.8 7.5 15.2 7.5 14Z" fill="#F4C25A" stroke="#E9A93A" /><path d="M9 19h4" /></svg>
  ) },
];
const P = { fill: "none", stroke: "#F4C25A", strokeWidth: 1.6, strokeLinecap: "round" as const };
const PERKS = [
  { k: "p1", icon: (
    <svg width="20" height="20" viewBox="0 0 20 20" {...P}><path d="M10 2.5v2M3.8 5l1.4 1.4M16.2 5l-1.4 1.4" /><path d="M6.6 12a3.4 3.4 0 1 1 6.8 0c0 1.1-.5 1.7-1.1 2.4H7.7c-.6-.7-1.1-1.3-1.1-2.4Z" /><path d="M8.3 17.5h3.4" /></svg>
  ) },
  { k: "p2", icon: (
    <svg width="20" height="20" viewBox="0 0 20 20" {...P} strokeLinejoin="round"><path d="M3.5 4.5h13v8h-7l-4 3v-3h-2Z" /><path d="M7 8.5h6" /></svg>
  ) },
  { k: "p3", icon: (
    <svg width="20" height="20" viewBox="0 0 20 20" {...P} strokeLinejoin="round"><rect x="3" y="5" width="14" height="10.5" rx="2" /><path d="m3.5 6 6.5 5 6.5-5" /></svg>
  ) },
];
