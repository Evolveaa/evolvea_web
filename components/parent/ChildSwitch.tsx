"use client";

import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createContext, useContext, useState, useTransition, type ReactNode } from "react";
import { showToast } from "@/components/ds/Toasts";
import { AddChildForm } from "@/components/parent/ChildForms";
import { ApSheet } from "@/components/ios/Overlays";
import { Ic, Initial } from "@/components/ios/ui";
import { setActiveChildAction } from "@/lib/parent/actions";

export interface KidOption {
  id: string;
  name: string;
  /** "7 rokov" */
  meta: string;
  avatar?: string;
}

export interface NavChild {
  id: string;
  name: string;
  meta?: string;
  avatar?: string | null;
}

interface Ctx {
  child: NavChild | null;
  kids: KidOption[];
}
const ChildCtx = createContext<Ctx>({ child: null, kids: [] });
export const ChildProvider = ({ value, children }: { value: Ctx; children: ReactNode }) => <ChildCtx.Provider value={value}>{children}</ChildCtx.Provider>;
export const useParentChild = () => useContext(ChildCtx);

/**
 * The round initial at the right of a large title. It opens "Ktoré dieťa cvičí?": the children with a check on the
 * active one and "Pridať ďalšie dieťa". Choosing a child re-renders the tab for that child.
 */
export function ChildAvatarButton() {
  const { child, kids } = useParentChild();
  const t = useTranslations("evParent.child");
  const tp = useTranslations("evParent.profile");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [pending, start] = useTransition();
  if (!child) return null;
  const close = () => {
    setOpen(false);
    setAdding(false);
  };
  const choose = (id: string) => {
    if (id === child.id) return close();
    start(async () => {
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
      <button type="button" aria-haspopup="dialog" aria-label={t("pillLabel", { value: child.name })} onClick={() => setOpen(true)} style={{ borderRadius: "50%" }}>
        <Initial name={child.name} />
      </button>
      <ApSheet open={open} onClose={close} title={adding ? t("add") : t("sheetTitle")}>
        {adding ? (
          <AddChildForm onDone={close} />
        ) : (
          <>
            <div className="ap-group" role="radiogroup" aria-label={t("sheetTitle")} aria-busy={pending || undefined}>
              {kids.map((k) => (
                <button key={k.id} type="button" role="radio" aria-checked={k.id === child.id} className="ap-row" style={{ ["--inset" as string]: "62px" }} onClick={() => choose(k.id)}>
                  <Initial name={k.name} />
                  <span className="ap-grow">
                    {k.name}
                    <span className="ap-sub ap-sec" style={{ display: "block" }}>
                      {k.meta}
                    </span>
                  </span>
                  {k.id === child.id && (
                    <span className="ap-check" aria-hidden="true">
                      <Ic.check size={18} strokeWidth={2.6} />
                    </span>
                  )}
                </button>
              ))}
            </div>
            <div className="ap-sp-s" />
            <div className="ap-group">
              <button type="button" className="ap-row ap-acc" onClick={() => setAdding(true)}>
                {t("add")}
              </button>
            </div>
          </>
        )}
      </ApSheet>
    </>
  );
}
