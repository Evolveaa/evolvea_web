import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import "./globals.css";
import { evFrauncesExt, evFrauncesLatin, evInterExt, evInterLatin } from "./fonts";

// Inter and Fraunces are self-hosted (app/fonts.ts, styles/ds/fonts): Google Fonts now
// answers with "/l/font?kit=…" URLs that next/font/google cannot map, and the build fails.
// The landing/legacy CSS reads --font-inter / --font-fraunces; both point at the
// variable latin + latin-ext faces (Slovak letters come from the latin-ext file).
const rootFontVars = [evInterLatin, evInterExt, evFrauncesLatin, evFrauncesExt].map((f) => f.variable).join(" ");
const rootFontStyle = {
  "--font-inter": "var(--ev-font-ui-latin), var(--ev-font-ui-ext)",
  "--font-fraunces": "var(--ev-font-read-latin), var(--ev-font-read-ext)",
} as CSSProperties;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return {
    title: t("title"),
    description: t("description"),
    // the app logo (two children + a bulb), same as the iOS/Android icon
    icons: {
      icon: [
        { url: "/favicon.svg", type: "image/svg+xml" },
        { url: "/icons/icon-192.png", type: "image/png", sizes: "192x192" },
      ],
      apple: "/apple-touch-icon.png",
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#0a0e18",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className={rootFontVars}
      style={rootFontStyle}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        {/* Resolve theme before first paint — no flash of the wrong theme. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','light');}try{if(/EvolveaApp/.test(navigator.userAgent))document.documentElement.classList.add('native');}catch(e){}})();",
          }}
        />
      </head>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
