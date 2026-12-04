"use client";

import { useState, type ReactNode } from "react";
import { Row, Sheet, type RowTrailing } from "@/components/ds";

/**
 * A list row that opens a sheet (Pokrok: history records and goals). The sheet
 * body is rendered by the server and passed in as `children`, so heavy content
 * (SessionDetail) never ships as client code.
 */
export function SheetRow({
  title,
  meta,
  trailing,
  trailingLabel,
  label,
  sheetTitle,
  className,
  children,
}: {
  title: ReactNode;
  meta?: ReactNode;
  trailing?: RowTrailing;
  trailingLabel?: string;
  /** accessible name of the row button, e.g. "Zobraziť záznam: Mačiatko na strome" */
  label?: string;
  sheetTitle: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Row
        onClick={() => setOpen(true)}
        title={title}
        meta={meta}
        trailing={trailing}
        trailingLabel={trailingLabel}
        wrap
        className={className}
        aria-label={label}
      />
      <Sheet open={open} onClose={() => setOpen(false)} title={sheetTitle}>
        {children}
      </Sheet>
    </>
  );
}
