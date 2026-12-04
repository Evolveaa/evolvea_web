import Link from "next/link";
import { Icon } from "@/components/ds";

/** Back link of a sub-screen (DS §8.3): chevron-left + label, 17px, --accent, 44 high. */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="pa-back">
      <Icon name="chevron-left" size={24} />
      <span>{label}</span>
    </Link>
  );
}
