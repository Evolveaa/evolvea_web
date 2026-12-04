import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ds";

/**
 * Therapist page header (DESIGN-WEB §5.3): optional back link (15/500 accent
 * with chevron-left), `large` title, `body` --soft lede, actions right and
 * bottom-aligned (one compact primary, others secondary). One <h1> per page.
 */
export default function PageHeader({
  title,
  lede,
  back,
  lead,
  actions,
  id,
}: {
  title: ReactNode;
  lede?: ReactNode;
  back?: { href: string; label: string };
  /** avatar disc before the title (family detail) */
  lead?: ReactNode;
  actions?: ReactNode;
  id?: string;
}) {
  return (
    <header className="tp-head">
      {back && (
        <Link href={back.href} className="tp-back">
          <Icon name="chevron-left" size={18} />
          {back.label}
        </Link>
      )}
      <div className="tp-head__row">
        {lead && <div className="tp-head__lead">{lead}</div>}
        <div className="tp-head__text">
          <h1 id={id} className="t-large">
            {title}
          </h1>
          {lede != null && <p className="tp-head__lede t-body t-soft">{lede}</p>}
        </div>
        {actions && <div className="tp-head__actions">{actions}</div>}
      </div>
    </header>
  );
}
