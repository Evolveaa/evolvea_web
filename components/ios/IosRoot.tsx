import "@/styles/ios.css";
import { cookies } from "next/headers";
import type { CSSProperties, ReactNode } from "react";
import { TextScaleProvider } from "@/components/ds/TextScale";
import { ThemeSync } from "@/components/ds/ThemeSync";
import { Toasts } from "@/components/ds/Toasts";
import { NativeBridge } from "@/components/native/NativeBridge";
import { Keyboard } from "@/components/ios/Keyboard";
import { APP_ROOT_ID, PORTAL_ID } from "@/lib/ui/portal";
import { TEXT_SCALE_COOKIE, parseTextScale } from "@/lib/ui/textScale";

/**
 * Root of the parent app (styles/ios.css): system font, system greys, one accent. Server component.
 *
 *   <div class="ap" style="--ts: …">
 *     <div id="ev-app">{children}</div>   ← made inert while a sheet is open
 *     <div id="ev-portal" />              ← sheets, alerts
 *     <Toasts ios />
 *
 * `--ts` is the text-size setting (cookie `ev_text_scale`: 1 · 1.12 · 1.24); it scales only the text read aloud.
 */
export default async function IosRoot({ children }: { children: ReactNode }) {
  const store = await cookies();
  const scale = parseTextScale(store.get(TEXT_SCALE_COOKIE)?.value);
  return (
    <div className="ap" style={{ "--ts": scale, "--text-scale": scale } as CSSProperties}>
      <TextScaleProvider initial={scale}>
        <div id={APP_ROOT_ID}>{children}</div>
        <div id={PORTAL_ID} />
        <Toasts ios />
        <ThemeSync />
        <NativeBridge />
        <Keyboard />
      </TextScaleProvider>
    </div>
  );
}
