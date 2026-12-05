"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { Icon, Sheet, showToast } from "@/components/ds";
import { ProfileAddChild } from "@/components/parent/ProfileAddChild";
import { ChildAvatar } from "@/components/v2/Avatars";
import { V2Icon } from "@/components/v2/V2Icon";
import { childAvatarVariant } from "@/lib/parent/avatar";
import { setActiveChildAction } from "@/lib/parent/actions";

export interface KidOption {
  id: string;
  name: string;
  /** "7 rokov · Mgr. Katarína Novotná" */
  meta: string;
  /** stored `children.avatar` ("a1".."a6" or an old emoji); without it the avatar is derived from the id */
  avatar?: string;
}

/**
 * Child pill + child sheet (DESIGN-WEB §2.3, §2.10). Shown only when the
 * account has more than one child. `pill` = avatar 24 + name (Cvičenia header),
 * `switch` = the "Prepnúť dieťa" link of the Profil child card. Choosing a child closes the sheet and
 * re-renders the tab for that child; the last row links another child.
 */
export function ChildSheet({
  kids,
  activeId,
  variant,
  chipMeta,
}: {
  kids: KidOption[];
  activeId: string;
  /** `chip` / `rail` = the Design v2 child chip of the shell (top bar / desktop rail foot), with the illustrated avatar */
  variant: "pill" | "switch" | "chip" | "rail";
  /** second line of the `rail` chip ("7 rokov") */
  chipMeta?: string;
}) {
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
      {(variant === "chip" || variant === "rail") && active ? (
        <button
          type="button"
          className={variant === "rail" ? "v2-who v2-who--flat" : "v2-who"}
          aria-haspopup="dialog"
          aria-label={t("pillLabel", { value: active.name })}
          onClick={() => setOpen(true)}
        >
          <ChildAvatar variant={childAvatarVariant(active.avatar, active.id)} size={variant === "rail" ? undefined : "s"} />
          <span className="v2-who__txt">
            <b>{active.name}</b>
            {chipMeta && <i>{chipMeta}</i>}
          </span>
          <Icon name="chevron-down" size={16} className="v2-who__chev" />
        </button>
      ) : variant === "switch" ? (
        <button type="button" className="v2-link v2-pf-switch" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <V2Icon name="people" />
          {t("switchChild")}
        </button>
      ) : (
        <button
          type="button"
          className="pa-pill pa-pill--child"
          aria-haspopup="dialog"
          aria-label={active ? t("pillLabel", { value: active.name }) : undefined}
          onClick={() => setOpen(true)}
        >
          {active && <ChildAvatar variant={childAvatarVariant(active.avatar, active.id)} size="s" />}
          <span>{active?.name}</span>
          <Icon name="chevron-down" size={16} />
        </button>
      )}
      <Sheet open={open} onClose={close} title={adding ? t("add") : t("sheetTitle")}>
        {adding ? (
          <ProfileAddChild onDone={close} />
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
                    <ChildAvatar variant={childAvatarVariant(k.avatar, k.id)} />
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
