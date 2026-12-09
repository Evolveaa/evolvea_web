"use client";

import "@/styles/ios.css";
import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * Full-screen global state (error boundary, 404) in the app look (styles/ios.css): a quiet icon, a title, one
 * secondary line and one blue button. System font only, no web font. It sits directly under the root layout, so it
 * renders its own `.ap` root (the pre-paint script on <html> already carries the theme).
 */
export default function StateView({
  icon,
  title,
  lead,
  action,
  appAction,
}: {
  icon: "search" | "info";
  title: string;
  lead: string;
  action?: { label: string; href?: string; onClick?: () => void };
  /** inside /app the button leads back to the exercises */
  appAction?: { label: string; href: string };
}) {
  const inApp = (usePathname() ?? "").startsWith("/app") && appAction && action?.href;
  const a: { label: string; href?: string; onClick?: () => void } | undefined = inApp ? appAction : action;
  return (
    <div className="ap">
      <main id="main" className="ap-page" style={{ minHeight: "100dvh", display: "flex" }}>
        <div className="ap-state-view" role="status">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--label3)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {icon === "search" ? (
              <>
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="M15.5 15.5L20 20" />
              </>
            ) : (
              <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5.5M12 7.6v.2" />
              </>
            )}
          </svg>
          <h1 className="ap-title3">{title}</h1>
          <p className="ap-sec">{lead}</p>
          {a &&
            (a.href ? (
              <Link href={a.href} className="ap-btn">
                {a.label}
              </Link>
            ) : (
              <button type="button" className="ap-btn" onClick={a.onClick}>
                {a.label}
              </button>
            ))}
        </div>
      </main>
    </div>
  );
}
