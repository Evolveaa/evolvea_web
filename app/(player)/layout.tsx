import DsRoot from "@/components/ds/DsRoot";
import { dsViewport } from "@/components/ds";

export const viewport = dsViewport;

/**
 * Full-screen focus layout for exercise play (no app chrome). The DS root
 * scopes the design system. styles/app.css (the 13 legacy task components)
 * is imported by ExercisePlayer itself, so conversation routes never load it.
 */
export default function PlayerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <DsRoot>{children}</DsRoot>;
}
