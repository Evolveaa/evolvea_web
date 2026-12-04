import "@/styles/app.css";
import DsRoot from "@/components/ds/DsRoot";
import { dsViewport } from "@/components/ds";

export const viewport = dsViewport;

/**
 * Full-screen focus layout for exercise play (no app chrome). The DS root
 * scopes the design system; styles/app.css stays for the 13 legacy task
 * components (docs/REDESIGN.md §4.2, D9).
 */
export default function PlayerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <DsRoot>{children}</DsRoot>;
}
