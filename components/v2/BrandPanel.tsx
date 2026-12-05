import type { ReactNode } from "react";
import { brandPanelInner } from "@/lib/v2/art";
import { areaClass } from "./Area";
import { ReadText, SectionLabel } from "./Type";
import type { AreaKey } from "@/lib/v2/areas";

export interface BrandPanelProps {
  /** top-left slot: the brand lockup (`<BrandMark onBlue />`) */
  brand?: ReactNode;
  /** top-right slot on mobile (e.g. the "Prihlásiť sa" link) */
  action?: ReactNode;
  /** the two Fraunces-italic question bubbles ("Prečo si to myslíš?", "Ako to vieš?") */
  questions?: readonly [string, string];
  /** the real product card that overlaps the panel's bottom edge (mobile) / floats bottom-right (desktop) */
  say?: { kicker: string; text: string };
  /** desktop-only product card with a picture ("Čo sem nepatrí?" · "Logika · 8–12 min") */
  example?: { src: string; title: string; meta: string; area: AreaKey };
  /** false = sphere + bulb only (sign-in, splash) */
  figures?: boolean;
  className?: string;
}

/**
 * Brand panel (SPEC §4 Onboarding, ASSETS family C): the icon blue as a radial field, the static white sphere, the
 * app icon's two cream children, the amber bulb and the synapse cluster rising from its rays, two question bubbles
 * and real product cards floating on top. Fill the panel's parent (mobile: 400 high; desktop: left half, r32).
 * Static: nothing moves. Never inside the player. The "say" card overlaps the bottom edge by 58 px on mobile, so
 * leave room under the panel (the copy block needs ~86 px of top padding).
 */
export function BrandPanel({ brand, action, questions, say, example, figures = true, className }: BrandPanelProps) {
  return (
    <div className={["v2-bpanel", className].filter(Boolean).join(" ")}>
      <div className="v2-bpanel__clip">
        <svg className="v2-bpanel__art" viewBox="0 0 1024 1024" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: brandPanelInner({ figures }) }} />
      </div>
      {(brand || action) && (
        <div className="v2-bpanel__top">
          {brand}
          {action}
        </div>
      )}
      {questions && (
        <>
          <span className="v2-qb v2-qb--1">{questions[0]}</span>
          <span className="v2-qb v2-qb--2">{questions[1]}</span>
        </>
      )}
      {example && (
        <div className={`v2-fcard v2-fcard--ex ${areaClass(example.area)}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- static SVG illustration from /public */}
          <img src={example.src} alt="" />
          <div>
            <b>{example.title}</b>
            <span>{example.meta}</span>
          </div>
        </div>
      )}
      {say && (
        <div className="v2-fcard v2-fcard--say">
          <SectionLabel plain icon="chat" accent>
            {say.kicker}
          </SectionLabel>
          <ReadText>{say.text}</ReadText>
        </div>
      )}
    </div>
  );
}
