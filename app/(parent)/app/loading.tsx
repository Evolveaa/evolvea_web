"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { LargeTitle } from "@/components/ios/LargeTitle";

/**
 * Parent tabs while the server renders: the real large title and one grey group in the real geometry, so the page
 * does not jump when it arrives. It only appears after 150 ms (a fast load shows nothing).
 */
export default function Loading() {
  const t = useTranslations("ev");
  const path = usePathname() ?? "";
  const key = path.startsWith("/app/progress") ? "progress" : path.startsWith("/app/profile") ? "profile" : path === "/app" ? "exercises" : null;
  return (
    <div className="ap-page ap-page--tabs ap-skeleton" aria-busy="true">
      {key && <LargeTitle title={t(`tabs.${key}`)} />}
      <div style={{ paddingTop: 12 }}>
        <div className="ap-group ap-skel" aria-hidden="true">
          {[58, 40, 52, 34].map((w, i) => (
            <div key={i} className="ap-row ap-row--static">
              <i style={{ width: `${w}%` }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
