import DsRoot from "@/components/ds/DsRoot";
import { dsViewportV2 } from "@/components/ds";

export const viewport = dsViewportV2;

/**
 * Full-screen focus layout for exercise play (no app chrome). The DS root scopes the design system and carries
 * `ev-v2` (Design v2 buttons and sheets); the conversation player wraps itself in `<V2Screen>` (the container of
 * the one mobile → desktop query). styles/app.css (the 13 legacy task components) is imported by ExercisePlayer
 * itself, so conversation routes never load it.
 */
export default function PlayerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <DsRoot className="ev-v2">{children}</DsRoot>;
}
