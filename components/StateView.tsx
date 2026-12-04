import "@/styles/ds/index.css";
import "@/styles/ds/screens/state.css";
import Link from "next/link";
import { dsFontVariables } from "@/app/fonts";
import { EmptyState, type IconName } from "@/components/ds";

/**
 * Full-screen global state (error boundary, 404): the DS empty-state look
 * (DESIGN §6.29) — a quiet 24px icon, a headline, one line of body and one
 * secondary button; no emoji badge, no gradient. It renders its own `.ev` root
 * because app/error.tsx and app/not-found.tsx sit directly under the root
 * layout, which has no DsRoot (and DsRoot is server-only). Text scale: default.
 */
export default function StateView({
  icon,
  title,
  lead,
  action,
  brandLabel,
}: {
  icon: IconName;
  title: string;
  lead: string;
  action?: { label: string; href?: string; onClick?: () => void };
  /** accessible name of the wordmark link */
  brandLabel: string;
}) {
  return (
    <div className={`ev ${dsFontVariables}`}>
      <div className="sv-screen">
        <header className="sv-top">
          <Link href="/" className="wordmark sv-brand" aria-label={brandLabel}>
            Evolvea
          </Link>
        </header>
        <main id="main" className="sv-main">
          <EmptyState level={1} icon={icon} title={title} body={lead} action={action} />
        </main>
      </div>
    </div>
  );
}
