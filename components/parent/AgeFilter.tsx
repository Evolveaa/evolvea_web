"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Icon, OptionList, Sheet } from "@/components/ds";
import { AGES, type AgeFilter as Filter } from "@/lib/conversation/age";

/**
 * DS §6.9 age pill next to the "Rozhovory" heading (DESIGN-WEB §3.1): filters
 * only the conversation list. Opens a sheet (dialog ≥ 768) with 6–12 rokov and
 * Všetky; the choice goes to `?age=` (not persisted, REDESIGN §1.2).
 */
export function AgeFilter({ value }: { value: Filter }) {
  const t = useTranslations("ev");
  const tp = useTranslations("evParent.home.conversations");
  const router = useRouter();
  const pathname = usePathname() ?? "/app";
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const label = value === "all" ? t("home.filter.all") : tp("agePill", { n: value });
  const options = [
    ...AGES.map((a) => ({ value: String(a), label: t("home.filter.age.option", { n: a }) })),
    { value: "all", label: t("home.filter.all") },
  ];
  return (
    <>
      <button
        type="button"
        className="pa-pill"
        aria-haspopup="dialog"
        aria-label={t("home.agePill.label", { value: label })}
        aria-busy={pending || undefined}
        onClick={() => setOpen(true)}
      >
        <span>{label}</span>
        <Icon name="chevron-down" size={16} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t("home.filter.sheetTitle")}>
        <OptionList
          label={t("home.filter.sheetTitle")}
          value={String(value)}
          options={options}
          onChange={(v) => {
            setOpen(false);
            startTransition(() => router.replace(`${pathname}?age=${v}`, { scroll: false }));
          }}
        />
      </Sheet>
    </>
  );
}
