import IosRoot from "@/components/ios/IosRoot";
import { iosViewport } from "@/components/ios/viewport";

export const viewport = iosViewport;

/**
 * Full-screen layout of the conversation player (/app/play/<slug>): no tab bar, the app root only (system font and
 * greys, styles/ios.css). The therapist preview and the legacy plan player stay in (player) with the design-system root.
 */
export default function PlayLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <IosRoot>{children}</IosRoot>;
}
