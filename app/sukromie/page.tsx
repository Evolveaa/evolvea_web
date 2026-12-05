import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import "@/styles/home.css";
import { homeFontVariables } from "@/components/home/fonts";
import HomeFx from "@/components/home/HomeFx";
import { withMail } from "@/components/home/rich";
import { ArrowUR } from "@/components/home/SourceCards";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("evHome.privacy");
  return {
    title: t("metaTitle"),
    alternates: { canonical: "https://www.evolvea.sk/sukromie" },
  };
}

export const viewport: Viewport = { themeColor: "#FAFAF8" };

const WL_ITEMS = ["wl1", "wl2", "wl3", "wl4"] as const;

/**
 * Privacy notice (public). What the waiting list stores, why, on what legal basis,
 * for how long, the data subject's rights, and a short part about app accounts.
 * No invented company name or registration number: the controller is "Evolvea,
 * info@evolvea.sk".
 */
export default async function PrivacyPage() {
  const t = await getTranslations("evHome");
  const p = (k: string) => t(`privacy.${k}`);
  const rich = (k: string) => withMail(t(`privacy.${k}`));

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
          {/* same as "/": parents can only join the waiting list for now; sign-in sits at the very bottom */}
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
        <Link className="hm-back" href="/">{p("back")}</Link>
        <h1>{p("title")}</h1>
        <p className="hm-lead">{p("lead")}</p>

        <h2>{p("controllerH")}</h2>
        <p>{rich("controllerP")}</p>

        <h2>{p("wlH")}</h2>
        <p>{p("wlIntro")}</p>
        <ul>
          {WL_ITEMS.map((k) => (
            <li key={k}>{p(k)}</li>
          ))}
        </ul>
        <p>{p("wlNo")}</p>

        <h2>{p("purposeH")}</h2>
        <p>{p("purposeP")}</p>

        <h2>{p("basisH")}</h2>
        <p>{p("basisP")}</p>

        <h2>{p("retentionH")}</h2>
        <p>{p("retentionP")}</p>

        <h2>{p("whereH")}</h2>
        <p>{p("whereP")}</p>

        <h2>{p("rightsH")}</h2>
        <p>{rich("rightsP")}</p>

        <h2>{p("appH")}</h2>
        <p>{p("appP1")}</p>
        <p>{p("appP2")}</p>

        <h2>{p("contactH")}</h2>
        <p>{rich("contactP")}</p>

        <p className="hm-doc-foot">
          Evolvea · {t("foot.copy")} · <Link href="/login">{t("hdr.login")}</Link>
        </p>
      </main>
    </div>
  );
}
