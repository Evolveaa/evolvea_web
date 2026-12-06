import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import "@/styles/home.css";
import { homeFontVariables } from "@/components/home/fonts";
import HomeFx from "@/components/home/HomeFx";
import { withMail } from "@/components/home/rich";
import { ArrowUR } from "@/components/home/SourceCards";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evHome.support");
  return {
    title: t("metaTitle"),
    alternates: { canonical: "https://www.evolvea.sk/podpora" },
  };
}

export const viewport: Viewport = { themeColor: "#FAFAF8" };

const QA = [1, 2, 3, 4] as const;

/** Support page (public; the App Store support URL): contact + the few questions parents ask. */
export default async function SupportPage() {
  const t = await getTranslations("evHome");
  const s = (k: string) => t(`support.${k}`);

  return (
    <div className={`hm ${homeFontVariables}`}>
      <HomeFx />
      <header className="hm-hdr hm-wrap">
        <Link className="hm-brand" href="/" aria-label={t("hdr.brandLabel")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/icon.svg" alt="" width={30} height={30} />
          <span>Evolvea</span>
        </Link>
        <nav className="hm-nav" aria-label={t("hdr.navLabel")}>
          <Link className="hm-slpl" href="/pre-logopedov" aria-label={t("hdr.slpAria")}>
            {t("hdr.slp")}
            <ArrowUR />
          </Link>
          <span className="hm-hdiv hm-mh" aria-hidden="true" />
          <Link className="hm-pill hm-mh hm-lift" href="/#zoznam">
            <i aria-hidden="true" />
            {t("hdr.cta")}
          </Link>
        </nav>
      </header>
      <main id="main" className="hm-wrap hm-doc">
        <Link className="hm-back" href="/">{t("privacy.back")}</Link>
        <h1>{s("title")}</h1>
        <p className="hm-lead">{withMail(s("lead"))}</p>
        {QA.map((n) => (
          <section key={n}>
            <h2>{s(`q${n}`)}</h2>
            <p>{s(`a${n}`)}</p>
          </section>
        ))}
        <h2>{s("contactH")}</h2>
        <p>{withMail(s("contactP"))}</p>
        <p className="hm-doc-foot">
          Evolvea · {t("foot.copy")} · <Link href="/sukromie">{t("foot.privacy")}</Link> ·{" "}
          <Link href="/login">{t("hdr.login")}</Link>
        </p>
      </main>
    </div>
  );
}
