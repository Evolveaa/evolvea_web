import Link from "next/link";
import { Icon } from "@/components/ds";

/**
 * DESIGN-WEB §2.5 subscription note (trial only): 20px clock in --soft, title
 * 15/20 600, foot line, plain link on the right. No tint, no colour.
 */
export function SubscriptionNote({
  title,
  line,
  action,
  href = "/app/checkout?from=home",
  className,
}: {
  title: string;
  line: string;
  action: string;
  href?: string;
  className?: string;
}) {
  return (
    <div className={["group pa-subnote", className].filter(Boolean).join(" ")}>
      <Icon name="clock" size={20} className="pa-subnote__icon" />
      <div className="pa-subnote__text">
        <p className="pa-subnote__title">{title}</p>
        <p className="t-foot t-soft">{line}</p>
      </div>
      <Link href={href} className="pa-subnote__link">
        {action}
      </Link>
    </div>
  );
}
