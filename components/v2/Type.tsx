import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { V2Icon } from "./V2Icon";
import type { V2IconName } from "@/lib/v2/art";

export type DisplaySize = "xxl" | "xl" | "l" | "m" | "s";

/**
 * Fraunces display roles (SPEC §2): xxl 56→88 · xl 40→56 · l 36→44 · m 27→30 · s 21→24.
 * The desktop size applies inside a `V2Screen` (container ≥ 900). Page titles, greetings, counts in words.
 */
export function DisplayTitle({
  size = "l",
  as: Tag = "h2",
  className,
  children,
  ...rest
}: { size?: DisplaySize; as?: ElementType; children: ReactNode } & HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={[`v2-d-${size}`, className].filter(Boolean).join(" ")} {...rest}>
      {children}
    </Tag>
  );
}

/** What the parent reads aloud (question, "Povedzte", quotes): Fraunces, scales with the text-size setting. */
export function ReadText({ large, as: Tag = "p", className, children, ...rest }: { large?: boolean; as?: ElementType; children: ReactNode } & HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={["v2-read", large && "v2-read--lg", className].filter(Boolean).join(" ")} {...rest}>
      {children}
    </Tag>
  );
}

/** A count: Fraunces numeral with an optional small unit ("10 min"). Digits in tiles, words in titles. */
export function Numeral({ children, unit, className }: { children: ReactNode; unit?: ReactNode; className?: string }) {
  return (
    <span className={["v2-num", className].filter(Boolean).join(" ")}>
      {children}
      {unit != null && <small> {unit}</small>}
    </span>
  );
}

/**
 * Overline with its short brand rule (the 24 × 2 dash at 55 %): "Pokrok · Miško", "Povedzte".
 * `plain` drops the rule (use with an icon inside cards), `accent` colours it for the "Povedzte" kicker.
 */
export function SectionLabel({
  children,
  plain,
  accent,
  icon,
  as: Tag = "p",
  className,
  ...rest
}: { children: ReactNode; plain?: boolean; accent?: boolean; icon?: V2IconName; as?: ElementType } & HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={["v2-kicker", (plain || icon) && "v2-kicker--plain", accent && "v2-kicker--accent", className].filter(Boolean).join(" ")} {...rest}>
      {icon && <V2Icon name={icon} size="xs" />}
      {children}
    </Tag>
  );
}

/** Section head: overline + Fraunces M title on the left, an optional link or chip on the right. */
export function SectionHead({ label, title, aside }: { label?: ReactNode; title: ReactNode; aside?: ReactNode }) {
  return (
    <div className="v2-sec-h">
      <div>
        {label && <SectionLabel>{label}</SectionLabel>}
        <DisplayTitle size="m" as="h2">
          {title}
        </DisplayTitle>
      </div>
      {aside}
    </div>
  );
}
