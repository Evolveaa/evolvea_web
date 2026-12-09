"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { AddChildForm, EditChildForm } from "@/components/parent/ChildForms";
import { ApSheet } from "@/components/ios/Overlays";
import { Chevron, Initial } from "@/components/ios/ui";

/**
 * The first group of Profil: the child (the initial, the name, "7 rokov"; it opens "Upraviť dieťa": name and age) and
 * the accent row "Pridať ďalšie dieťa".
 */
export function ProfileChild({
  child,
  ageText,
}: {
  child: { id: string; name: string; avatar: string; birthYear: number | null };
  ageText: string | null;
}) {
  const t = useTranslations("evParent.profile");
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  return (
    <>
      <div className="ap-group">
        <button type="button" className="ap-row" style={{ padding: "12px 16px", ["--inset" as string]: "16px" }} aria-haspopup="dialog" aria-label={t("edit.open", { name: child.name })} onClick={() => setEditing(true)}>
          <Initial name={child.name} xl />
          <span className="ap-grow">
            <span className="ap-title3" style={{ display: "block" }}>
              {child.name}
            </span>
            {ageText && (
              <span className="ap-sub ap-sec" style={{ display: "block" }}>
                {ageText}
              </span>
            )}
          </span>
          <Chevron />
        </button>
        <button type="button" className="ap-row ap-acc" aria-haspopup="dialog" onClick={() => setAdding(true)}>
          {t("addChild")}
        </button>
      </div>
      <ApSheet open={editing} onClose={() => setEditing(false)} title={t("edit.title")}>
        <EditChildForm child={child} onDone={() => setEditing(false)} />
      </ApSheet>
      <ApSheet open={adding} onClose={() => setAdding(false)} title={t("addChild")}>
        <AddChildForm onDone={() => setAdding(false)} />
      </ApSheet>
    </>
  );
}
