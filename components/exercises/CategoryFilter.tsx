"use client";

import { useTranslations } from "next-intl";
import { FOCUS_CATEGORIES, type FocusKey } from "@/lib/exercises/categories";
import { FILTER_AGES } from "@/lib/therapist/library";
import PillSelect from "./PillSelect";

/** "all", a purpose category or the conversation group. */
export type FocusFilter = FocusKey | "conversation" | "all";
/** a specific age or every age */
export type AgeFilter = number | "all";

/**
 * The filter pills of the library and of the plan builder (kept in one place
 * so both screens stay in lockstep): Oblasť · Vek · (Úroveň). Controlled by the parent.
 */
export default function CategoryFilter({
  focus,
  setFocus,
  age,
  setAge,
  difficulty,
  setDifficulty,
  withConversation = true,
}: {
  focus: FocusFilter;
  setFocus: (f: FocusFilter) => void;
  age: AgeFilter;
  setAge: (a: AgeFilter) => void;
  /** 0 = any; omit both props to hide the level pill */
  difficulty?: number;
  setDifficulty?: (d: number) => void;
  withConversation?: boolean;
}) {
  const t = useTranslations("therapist.library");
  const tt = useTranslations("evTherapist.filters");
  const tcat = useTranslations("categories");
  const te = useTranslations("ev");

  return (
    <div className="tp-filters" role="group" aria-label={tt("label")}>
      <PillSelect label={tt("area")} value={focus} active={focus !== "all"} onChange={(v) => setFocus(v as FocusFilter)}>
        <option value="all">{tt("allAreas")}</option>
        {withConversation && <option value="conversation">{tt("conversation")}</option>}
        {FOCUS_CATEGORIES.map((c) => (
          <option key={c.key} value={c.key}>
            {tcat(c.key)}
          </option>
        ))}
      </PillSelect>
      <PillSelect
        label={tt("age")}
        value={String(age)}
        active={age !== "all"}
        onChange={(v) => setAge(v === "all" ? "all" : Number(v))}
      >
        <option value="all">{t("allAges")}</option>
        {FILTER_AGES.map((a) => (
          <option key={a} value={a}>
            {te("count.years", { n: a })}
          </option>
        ))}
      </PillSelect>
      {difficulty !== undefined && setDifficulty && (
        <PillSelect label={tt("level")} value={String(difficulty)} active={difficulty !== 0} onChange={(v) => setDifficulty(Number(v))}>
          <option value="0">{tt("anyLevel")}</option>
          {[1, 2, 3].map((d) => (
            <option key={d} value={d}>
              {tt("levelN", { n: d })}
            </option>
          ))}
        </PillSelect>
      )}
    </div>
  );
}
