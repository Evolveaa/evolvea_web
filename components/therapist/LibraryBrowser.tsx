"use client";

import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { useTranslations } from "next-intl";
import { Button, EmptyState, IconButton, SectionHeader, Segmented, Switch, Tag, TextField } from "@/components/ds";
import CategoryFilter, { type AgeFilter, type FocusFilter } from "@/components/exercises/CategoryFilter";
import { CellTitle, DataTable, type TableColumn, type TableRow } from "@/components/therapist/DataTable";
import type { Area } from "@/lib/conversation/types";
import { duplicateExerciseAction, toggleExerciseActiveAction } from "@/lib/therapist/actions";
import { DOMAINS, type ExerciseDomain, type ExerciseModality } from "@/lib/exercises/types";
import { focusOf } from "@/lib/exercises/categories";
import { fitsAge } from "@/lib/therapist/conversation";
import { byConversationNumber } from "@/lib/therapist/library";

/** Submit with a pending state — a double click would otherwise run the server action twice. */
function DuplicateButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <IconButton type="submit" icon="copy" label={label} look="plain" iconSize={20} aria-busy={pending || undefined} disabled={pending} />;
}

export interface LibraryRow {
  id: string;
  title: string;
  domain: ExerciseDomain;
  modality: ExerciseModality;
  difficulty: number;
  duration_minutes: number;
  age_min: number;
  age_max: number;
  summary: string;
  is_builtin: boolean;
  is_active: boolean;
  mine: boolean;
  /** "conversation" for the 20 parent–child conversation exercises */
  kind: "conversation" | "exercise";
  area: Area | null;
  slug: string | null;
  /** questions (conversation) or tasks (other types); 0 = unknown */
  count: number;
}

const CONVERSATION_PREVIEW = 3;

export default function LibraryBrowser({ exercises }: { exercises: LibraryRow[] }) {
  const t = useTranslations("therapist.library");
  const tt = useTranslations("evTherapist");
  const te = useTranslations("ev");
  const td = useTranslations("domains");

  const [focus, setFocus] = useState<FocusFilter>("all");
  const [age, setAge] = useState<AgeFilter>("all");
  const [difficulty, setDifficulty] = useState(0);
  const [search, setSearch] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);
  const [view, setView] = useState<"list" | "grid">("list");
  const [allConversations, setAllConversations] = useState(false);

  const areaOf = (e: LibraryRow) => (e.area ? te(`area.${e.area}.name`) : td(e.domain));

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter(
      (e) =>
        (focus === "all" || (focus === "conversation" ? e.kind === "conversation" : e.kind !== "conversation" && focusOf(e.domain) === focus)) &&
        (age === "all" || fitsAge(age, e.age_min, e.age_max)) &&
        (difficulty === 0 || e.difficulty === difficulty) &&
        (!onlyMine || e.mine) &&
        (q === "" ||
          e.title.toLowerCase().includes(q) ||
          e.summary.toLowerCase().includes(q) ||
          td(e.domain).toLowerCase().includes(q) ||
          (e.area ? te(`area.${e.area}.name`).toLowerCase().includes(q) : false)),
    );
  }, [exercises, focus, age, difficulty, search, onlyMine, td, te]);

  const conversationAll = exercises.filter((e) => e.kind === "conversation");
  const conversation = useMemo(() => filtered.filter((e) => e.kind === "conversation").sort(byConversationNumber), [filtered]);
  const filtersOn = focus !== "all" || age !== "all" || difficulty !== 0 || onlyMine || search.trim() !== "";

  function clearFilters() {
    setFocus("all");
    setAge("all");
    setDifficulty(0);
    setSearch("");
    setOnlyMine(false);
  }

  const columns = (countLabel: string): TableColumn[] => [
    { key: "title", label: tt("library.colExercise"), width: "minmax(0, 2.6fr)" },
    { key: "area", label: tt("library.colArea"), width: "minmax(0, 1.5fr)", narrow: "meta" },
    { key: "age", label: tt("library.colAge"), width: "64px", narrow: "meta" },
    { key: "level", label: tt("library.colLevel"), width: "64px", narrow: "meta" },
    { key: "count", label: countLabel, width: "72px", narrow: "meta" },
    { key: "min", label: tt("library.colMin"), width: "52px", align: "end", narrow: "meta" },
    { key: "actions", label: <span className="visually-hidden">{tt("library.colActions")}</span>, width: "minmax(210px, 1.3fr)", narrow: "actions" },
  ];

  function actions(e: LibraryRow) {
    return (
      <span className="tp-actions">
        <Button href={`/therapist/preview/${e.id}`} variant="secondary" size="xs" block={false}>
          {t("preview")}
        </Button>
        {e.kind !== "conversation" && (
          <form action={duplicateExerciseAction}>
            <input type="hidden" name="exercise_id" value={e.id} />
            <DuplicateButton label={`${t("duplicate")}: ${e.title}`} />
          </form>
        )}
        {e.mine && (
          <>
            <Button href={`/therapist/library/${e.id}`} variant="secondary" size="xs" block={false}>
              {t("edit")}
            </Button>
            <form action={toggleExerciseActiveAction} className="tp-toggle">
              <input type="hidden" name="exercise_id" value={e.id} />
              <input type="hidden" name="active" value={String(!e.is_active)} />
              <Switch
                checked={e.is_active}
                label={`${e.is_active ? t("deactivate") : t("activate")}: ${e.title}`}
                onChange={(ev) => ev.currentTarget.form?.requestSubmit()}
              />
            </form>
          </>
        )}
      </span>
    );
  }

  const titleCell = (e: LibraryRow) => (
    <CellTitle
      title={
        <span className="tp-title-row">
          <span className="tp-title-row__text">{e.title}</span>
          {e.kind === "conversation" && <Tag className="tp-tag">{tt("library.tagConversation")}</Tag>}
          {e.mine && <Tag className="tp-tag">{t("mine")}</Tag>}
          {!e.is_active && <Tag className="tp-tag">{t("inactive")}</Tag>}
        </span>
      }
      meta={e.summary}
    />
  );

  const toRow = (e: LibraryRow): TableRow => ({
    key: e.id,
    cells: {
      title: titleCell(e),
      area: <span className="tp-soft">{areaOf(e)}</span>,
      // wide: bare numbers under their column heading; collapsed: labelled units like the plan builder
      age: (
        <>
          <span className="ds-num tp-wide">{e.age_min}–{e.age_max}</span>
          <span className="tp-narrow-only">{tt("library.ageLabelled", { min: e.age_min, max: e.age_max })}</span>
        </>
      ),
      level: (
        <>
          <span className="ds-num tp-wide">{e.difficulty}</span>
          <span className="tp-narrow-only">{tt("library.levelN", { n: e.difficulty })}</span>
        </>
      ),
      count: (
        <>
          <span className="ds-num tp-wide">{e.count > 0 ? e.count : "—"}</span>
          {e.count > 0 && (
            <span className="tp-narrow-only">{e.kind === "conversation" ? te("count.questions", { n: e.count }) : tt("builder.tasksN", { n: e.count })}</span>
          )}
        </>
      ),
      min: (
        <>
          <span className="ds-num tp-wide">{e.duration_minutes}</span>
          <span className="tp-narrow-only">{te("common.minutes", { n: e.duration_minutes })}</span>
        </>
      ),
      actions: actions(e),
    },
  });

  const group = (key: string, title: string, rows: LibraryRow[], countLabel: string, aside: string, footer?: React.ReactNode) => (
    <section key={key} aria-labelledby={`lib-${key}`}>
      <SectionHeader id={`lib-${key}`} title={title} aside={<span className="t-foot t-soft">{aside}</span>} />
      {view === "list" ? (
        <DataTable labelledBy={`lib-${key}`} columns={columns(countLabel)} rows={rows.map(toRow)} footer={footer} />
      ) : (
        <>
          <ul className="tp-grid">
            {rows.map((e) => (
              <li key={e.id} className="note tp-card">
                <p className="tp-card__title">
                  {e.title}
                  {e.kind === "conversation" && <Tag className="tp-tag">{tt("library.tagConversation")}</Tag>}
                  {e.mine && <Tag className="tp-tag">{t("mine")}</Tag>}
                  {!e.is_active && <Tag className="tp-tag">{t("inactive")}</Tag>}
                </p>
                <p className="tp-card__meta t-foot t-soft">
                  {areaOf(e)} · {te("exercise.ages", { min: e.age_min, max: e.age_max })} · {tt("library.levelN", { n: e.difficulty })} ·{" "}
                  {te("common.minutes", { n: e.duration_minutes })}
                </p>
                <p className="tp-card__summary t-callout">{e.summary}</p>
                {actions(e)}
              </li>
            ))}
          </ul>
          {footer && <div className="tp-grid-foot">{footer}</div>}
        </>
      )}
    </section>
  );

  const conversationShown = allConversations ? conversation : conversation.slice(0, CONVERSATION_PREVIEW);
  const conversationAside =
    age !== "all" || filtersOn
      ? age !== "all"
        ? tt("library.conversationOfAge", { shown: conversation.length, total: conversationAll.length, age })
        : tt("library.conversationOf", { shown: conversation.length, total: conversationAll.length })
      : tt("library.conversationCount", { n: conversationAll.length });

  return (
    <>
      <div className="tp-toolbar">
        <div className="tp-toolbar__search">
          <TextField
            label={t("search")}
            hideLabel
            size="sm"
            icon="search"
            type="search"
            placeholder={t("search")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <CategoryFilter
          focus={focus}
          setFocus={setFocus}
          age={age}
          setAge={setAge}
          difficulty={difficulty}
          setDifficulty={setDifficulty}
          withConversation={conversationAll.length > 0}
        />
        <label className="tp-switch-label">
          <Switch checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />
          <span>{t("onlyMine")}</span>
        </label>
        <Segmented
          name="lib-view"
          label={t("viewLabel")}
          value={view}
          onChange={setView}
          options={[
            { value: "list", label: t("viewList") },
            { value: "grid", label: t("viewGrid") },
          ]}
          className="tp-toolbar__view"
        />
      </div>
      <p className="visually-hidden" role="status" aria-live="polite">
        {t("count", { count: filtered.length })}
      </p>

      {filtered.length === 0 ? (
        <EmptyState
          icon="search"
          title={t("noResults")}
          action={filtersOn ? { label: t("clearFilters"), onClick: clearFilters } : undefined}
        />
      ) : (
        <>
          {conversation.length > 0 &&
            group(
              "conversation",
              tt("library.conversationTitle"),
              conversationShown,
              tt("library.colQuestions"),
              conversationAside,
              conversation.length > CONVERSATION_PREVIEW ? (
                <button type="button" className="tp-link" aria-expanded={allConversations} onClick={() => setAllConversations((v) => !v)}>
                  {allConversations ? tt("library.showFewer") : tt("library.showAllConversations", { n: conversation.length })}
                </button>
              ) : undefined,
            )}
          {DOMAINS.map((domain) => {
            const rows = filtered.filter((e) => e.kind !== "conversation" && e.domain === domain);
            if (rows.length === 0) return null;
            return group(domain, td(domain), rows, tt("library.colTasks"), t("count", { count: rows.length }));
          })}
        </>
      )}
    </>
  );
}
