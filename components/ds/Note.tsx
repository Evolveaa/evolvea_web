import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export interface NoteProps {
  children: ReactNode;
  /** optional 24px leading icon in --accent (privacy note uses 'lock') */
  icon?: IconName;
  /** optional bold first line (row 600) */
  title?: ReactNode;
  className?: string;
  /** e.g. role="status" for a form-level confirmation */
  role?: string;
  id?: string;
}

/** DESIGN.md §6.12: --surface, radius 14, hairline, padding 14/16, `body` text. */
export function Note({ children, icon, title, className, role, id }: NoteProps) {
  return (
    <div className={["note", icon && "note--icon", className].filter(Boolean).join(" ")} role={role} id={id}>
      {icon && <Icon name={icon} size={24} className="note__icon" />}
      <div className="note__body">
        {title != null && <div className="note__title">{title}</div>}
        {children}
      </div>
    </div>
  );
}
