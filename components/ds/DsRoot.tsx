import "@/styles/ds/index.css";
import { cookies } from "next/headers";
import type { CSSProperties, ReactNode } from "react";
import { dsFontVariables } from "@/app/fontsPreload";
import { APP_ROOT_ID, PORTAL_ID } from "@/lib/ui/portal";
import { TEXT_SCALE_COOKIE, parseTextScale } from "@/lib/ui/textScale";
import { TextScaleProvider } from "./TextScale";
import { ThemeSync } from "./ThemeSync";
import { NativeBridge } from "@/components/native/NativeBridge";
import { Toasts } from "./Toasts";

/**
 * The design-system root (server component; docs/REDESIGN.md §4.2). Every
 * layout that uses the DS renders exactly one:
 *
 *   <div class="ev {font variables}" style="--text-scale: …">
 *     <div id="ev-app" class="ev-app">{children}</div>   ← made inert while a modal is open
 *     <div id="ev-portal" />                              ← sheets, dialogs, viewers
 *     <Toasts />                                          ← one toast host per page
 *   </div>
 *
 * - imports styles/ds/index.css (all DS rules are scoped to `.ev`);
 * - applies the variable Inter / Fraunces faces from app/fonts.ts (self-hosted);
 * - reads the `ev_text_scale` cookie so the spoken text renders at the chosen
 *   size on the first paint (TextSizeControl updates cookie + property).
 * Not exported from components/ds/index.ts (it reads cookies → server only).
 */
export default async function DsRoot({ children, className }: { children: ReactNode; className?: string }) {
  const store = await cookies();
  const scale = parseTextScale(store.get(TEXT_SCALE_COOKIE)?.value);
  return (
    <div
      className={["ev", dsFontVariables, className].filter(Boolean).join(" ")}
      style={{ "--text-scale": scale } as CSSProperties}
    >
      <TextScaleProvider initial={scale}>
        <div id={APP_ROOT_ID} className="ev-app">
          {children}
        </div>
        <div id={PORTAL_ID} />
        <Toasts />
        <ThemeSync />
        <NativeBridge />
      </TextScaleProvider>
    </div>
  );
}
