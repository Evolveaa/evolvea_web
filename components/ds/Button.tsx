"use client";

import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, MouseEvent, ReactNode, Ref } from "react";
import { Icon, type IconName } from "./Icon";

export type ButtonVariant = "primary" | "secondary" | "text";
/**
 * md = 52 (default) · card = 48 (recommended card, empty state) · small = 40 auto width ·
 * compact = 44 desktop tool (DESIGN-WEB §2.14) · xs = 36 inside tables (secondary only)
 */
export type ButtonSize = "md" | "card" | "small" | "compact" | "xs";

interface Common {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** full width (default for primary/secondary at md/card); text, small, compact and xs are never block by default */
  block?: boolean;
  /** optional leading icon (18px; 16px at xs) */
  icon?: IconName;
  /** pending state (e.g. a server action is running): aria-busy + inert */
  busy?: boolean;
  className?: string;
  children: ReactNode;
}

type AsLink = Common & {
  href: string;
  disabled?: boolean;
  /** next/link prefetch (internal links only) */
  prefetch?: boolean;
  ref?: Ref<HTMLAnchorElement>;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children" | "href">;
type AsButton = Common & { href?: undefined; ref?: Ref<HTMLButtonElement> } & Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    "className" | "children"
  >;
export type ButtonProps = AsLink | AsButton;

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", block?: boolean, extra?: string) {
  const blockByDefault = variant !== "text" && (size === "md" || size === "card");
  const isBlock = block ?? blockByDefault;
  return ["ds-btn", `ds-btn--${variant}`, size !== "md" && `ds-btn--${size}`, isBlock && "ds-btn--block", extra]
    .filter(Boolean)
    .join(" ");
}

const isInternal = (href: string) => href.startsWith("/") && !href.startsWith("//");

/**
 * DESIGN.md §6.1–6.3. One primary (filled) button per screen, at the bottom (or
 * last in a form). Renders a next/link for internal `href`s, an <a> for others,
 * otherwise a <button type="button"> (pass type="submit" inside forms).
 * Disabled stays focusable and announced (aria-disabled) but does nothing.
 */
export function Button(props: ButtonProps) {
  const { variant = "primary", size = "md", block, icon, busy, className, children, ...rest } = props;
  const cls = buttonClass(variant, size, block, className);
  const inner = (
    <>
      {icon && <Icon name={icon} size={size === "xs" ? 16 : 18} />}
      <span className="ds-btn__label">{children}</span>
    </>
  );
  if (rest.href !== undefined) {
    const { disabled, href, prefetch, onClick, ...a } = rest as AsLink;
    const off = disabled || busy;
    const common = {
      ...a,
      className: cls,
      "aria-disabled": disabled || undefined,
      "aria-busy": busy || undefined,
      tabIndex: disabled ? -1 : a.tabIndex,
      onClick: off ? (e: MouseEvent<HTMLAnchorElement>) => e.preventDefault() : onClick,
    };
    return isInternal(href) ? (
      <Link href={href} prefetch={prefetch} {...common}>
        {inner}
      </Link>
    ) : (
      <a href={href} {...common}>
        {inner}
      </a>
    );
  }
  const { disabled, type, onClick, ...b } = rest as AsButton;
  const off = disabled || busy;
  return (
    <button
      {...b}
      type={type ?? "button"}
      className={cls}
      // keep it focusable + announced; block activation (also blocks form submit)
      aria-disabled={disabled || undefined}
      aria-busy={busy || undefined}
      onClick={off ? (e) => e.preventDefault() : onClick}
    >
      {inner}
    </button>
  );
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: IconName;
  /** required: icon-only buttons need an accessible name */
  label: string;
  /** plain (transparent, 24px icon) or round (36px --fill disc, 18px icon; picture pager) */
  look?: "plain" | "round";
  iconSize?: number;
  ref?: Ref<HTMLButtonElement>;
}

/** 44×44 icon-only button (close X in player/sheets, pager arrows). */
export function IconButton({ icon, label, look = "plain", iconSize, className, type, disabled, onClick, ...rest }: IconButtonProps) {
  const size = iconSize ?? (look === "round" ? 18 : 24);
  return (
    <button
      {...rest}
      type={type ?? "button"}
      className={["ds-icon-btn", `ds-icon-btn--${look}`, className].filter(Boolean).join(" ")}
      aria-label={label}
      aria-disabled={disabled || undefined}
      onClick={disabled ? (e) => e.preventDefault() : onClick}
    >
      <span className="ds-icon-btn__face">
        <Icon name={icon} size={size} />
      </span>
    </button>
  );
}
