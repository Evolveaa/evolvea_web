import "@/styles/ds/screens/auth.css";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import AuthLanguage from "@/components/auth/AuthLanguage";
import { Icon, dsViewport, type IconName } from "@/components/ds";
import { BrandMark } from "@/components/v2/BrandMark";
import { V2Icon } from "@/components/v2/V2Icon";
import DsRoot from "@/components/ds/DsRoot";
import { THERAPIST_ENABLED } from "@/lib/therapist";

export const viewport = dsViewport;

type PointKey = "point1" | "point2" | "point3" | "point1Solo" | "point2Solo";
/** B2C (default): the trust lines say nothing about a therapist; with EVOLVEA_THERAPIST=on the original lines return. */
const POINTS: { key: PointKey; icon: IconName }[] = THERAPIST_ENABLED
  ? [
      { key: "point1", icon: "calendar" },
      { key: "point2", icon: "speech" },
      { key: "point3", icon: "lock" },
    ]
  : [
      { key: "point1Solo", icon: "calendar" },
      { key: "point2Solo", icon: "speech" },
      { key: "point3", icon: "lock" },
    ];

/**
 * Calm frame for sign-in, sign-up and password reset (DESIGN-WEB §3.6, §5.2), in the v2 look of the app behind it
 * (`ev-v2`: the same paper ground, serif headline, v2 inputs and pill button), so signing in does not feel like
 * switching products. Phone / tablet: the app icon + name and a subtle language switcher on top, one form column
 * (400), the trust line at the foot ("Údaje uložené v EÚ"). ≥ 1100: a `--surface` left panel (wordmark, statement, three trust
 * lines, disclaimer; no imagery) next to the form. The theme toggle is not
 * here: the system theme applies before sign-in (§9.9).
 */
export default async function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const t = await getTranslations("evAuth");
  const te = await getTranslations("ev");

  return (
    <DsRoot className="ev-v2">
      <div className="au-shell">
        <a className="skip-link" href="#main">
          {te("common.skipToContent")}
        </a>

        <aside className="au-aside">
          <Link href="/" className="au-wordmark au-aside__brand" aria-label={t("brandLabel")}>
            <BrandMark name="Evolvea" />
          </Link>
          <div className="au-aside__body">
            <p className="au-aside__title">{t(THERAPIST_ENABLED ? "panel.headline" : "panel.headlineSolo")}</p>
            <ul className="au-trust">
              {POINTS.map(({ key, icon }) => (
                <li key={key}>
                  <Icon name={icon} size={24} />
                  <span>{t(`panel.${key}`)}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="t-foot t-soft">{t("panel.disclaimer")}</p>
        </aside>

        <div className="au-col">
          <header className="au-top">
            <Link href="/" className="au-wordmark" aria-label={t("brandLabel")}>
              <BrandMark name="Evolvea" />
            </Link>
            <AuthLanguage />
          </header>
          <main id="main" className="au-main" tabIndex={-1}>
            {children}
          </main>
          <p className="au-trustline">
            <V2Icon name="lock" size="xs" />
            {t("trust")}
          </p>
        </div>
      </div>
    </DsRoot>
  );
}
