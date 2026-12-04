"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import RedeemInviteForm from "@/components/app/RedeemInviteForm";
import { Avatar, Icon, Sheet, showToast } from "@/components/ds";
import { setActiveChildAction } from "@/lib/parent/actions";

export interface KidOption {
  id: string;
  name: string;
  /** "7 rokov · Mgr. Katarína Novotná" */
  meta: string;
}

/**
 * Child pill + child sheet (DESIGN-WEB §2.3, §2.10). Shown only when the
 * account has more than one child. `pill` = avatar 24 + name (Cvičenia header),
 * `switch` = "Prepnúť" (Profil header). Choosing a child closes the sheet and
 * re-renders the tab for that child; the last row links another child.
 */
export function ChildSheet({ kids, activeId, variant }: { kids: KidOption[]; activeId: string; variant: "pill" | "switch" }) {
  const t = useTranslations("evParent.child");
  const tp = useTranslations("evParent.profile");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [pending, startTransition] = useTransition();
  const active = kids.find((k) => k.id === activeId) ?? kids[0];

  const close = () => {
    setOpen(false);
    setAdding(false);
  };
  const choose = (id: string) => {
    if (id === activeId) {
      close();
      return;
    }
    startTransition(async () => {
      try {
        await setActiveChildAction(id);
        close();
        router.refresh();
      } catch {
        close();
        showToast(tp("saveError"));
      }
    });
  };

  return (
    <>
      <button
        type="button"
        className={variant === "pill" ? "pa-pill pa-pill--child" : "pa-pill"}
        aria-haspopup="dialog"
        aria-label={variant === "pill" && active ? t("pillLabel", { value: active.name }) : undefined}
        onClick={() => setOpen(true)}
      >
        {variant === "pill" && active ? (
          <>
            <Avatar name={active.name} size={24} />
            <span>{active.name}</span>
          </>
        ) : (
          <span>{t("switch")}</span>
        )}
        <Icon name="chevron-down" size={16} />
      </button>
      <Sheet open={open} onClose={close} title={adding ? t("add") : t("sheetTitle")}>
        {adding ? (
          <RedeemInviteForm variant="sheet" onLinked={close} />
        ) : (
          <>
            <div role="radiogroup" aria-label={t("sheetTitle")} className="pa-kids" aria-busy={pending || undefined}>
              {kids.map((k) => {
                const on = k.id === activeId;
                return (
                  <button
                    key={k.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    className="pa-kid"
                    onClick={() => choose(k.id)}
                  >
                    <Avatar name={k.name} size={40} />
                    <span className="pa-kid__text">
                      <span className="t-row">{k.name}</span>
                      <span className="t-foot t-soft">{k.meta}</span>
                    </span>
                    {on ? <Icon name="tick" size={20} className="pa-kid__tick" /> : <span />}
                  </button>
                );
              })}
            </div>
            <button type="button" className="link pa-kids__add" onClick={() => setAdding(true)}>
              <Icon name="plus" size={20} />
              <span>{t("add")}</span>
            </button>
          </>
        )}
      </Sheet>
    </>
  );
}
