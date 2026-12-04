import type { ReactNode } from "react";
import { Button } from "./Button";
import { Icon, type IconName } from "./Icon";

export interface EmptyStateProps {
  icon?: IconName;
  title: ReactNode;
  body?: ReactNode;
  /** secondary button (auto width, height 48); give href (link) or onClick (client callers only) */
  action?: { label: string; href?: string; onClick?: () => void };
  /** heading level of the title (default 2; a standalone error/404 screen uses 1) */
  level?: 1 | 2 | 3;
  className?: string;
  children?: ReactNode;
}

/**
 * DESIGN.md §6.29: centred, max-width 280, 24px --soft icon, headline title,
 * body --soft, secondary button. No illustration, no emoji.
 */
export function EmptyState({ icon, title, body, action, level = 2, className, children }: EmptyStateProps) {
  const H = `h${level}` as "h1" | "h2" | "h3";
  return (
    <div className={className ? `empty-state ${className}` : "empty-state"}>
      {icon && <Icon name={icon} size={24} className="empty-state__icon" />}
      <H className="empty-state__title t-headline">{title}</H>
      {body != null && <p className="empty-state__body t-body t-soft">{body}</p>}
      {action &&
        (action.href != null ? (
          <Button variant="secondary" size="card" block={false} href={action.href} onClick={action.onClick} className="empty-state__action">
            {action.label}
          </Button>
        ) : (
          <Button variant="secondary" size="card" block={false} onClick={action.onClick} className="empty-state__action">
            {action.label}
          </Button>
        ))}
      {children}
    </div>
  );
}
