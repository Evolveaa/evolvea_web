import { getTranslations } from "next-intl/server";
import AuthLanguage from "@/components/auth/AuthLanguage";
import IosRoot from "@/components/ios/IosRoot";
import { iosViewport } from "@/components/ios/viewport";

export const viewport = iosViewport;

/**
 * Frame of sign-in, waiting list and password reset: the app root (system font, system greys, styles/ios.css), one
 * centred column (416), a quiet language control at the top right. No side panel, no imagery. The system theme applies
 * before sign-in.
 */
export default async function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const te = await getTranslations("ev");
  return (
    <IosRoot>
      <div className="ap-auth">
        <a className="ap-skip skip-link" href="#main">
          {te("common.skipToContent")}
        </a>
        <header className="ap-auth-top">
          <AuthLanguage />
        </header>
        <main id="main" className="ap-auth-main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </IosRoot>
  );
}
