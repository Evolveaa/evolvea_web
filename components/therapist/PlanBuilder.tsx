"use client";

import { useMemo, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { unstable_rethrow } from "next/navigation";
import { Button, DayHeader, EmptyState, FieldError, Group, Icon, Segmented, Stepper, Tag, TextArea, TextField } from "@/components/ds";
import CategoryFilter, { type AgeFilter, type FocusFilter } from "@/components/exercises/CategoryFilter";
import PageHeader from "@/components/therapist/PageHeader";
import TemplatesMenu from "@/components/therapist/TemplatesMenu";
import type { PlanTemplateRow, TemplateItem } from "@/lib/data/clinical";
import type { Area } from "@/lib/conversation/types";
import { DOMAINS, type ExerciseDomain } from "@/lib/exercises/types";
import { focusOf } from "@/lib/exercises/categories";
import { publishPlanAction, type PlanItemInput } from "@/lib/therapist/actions";
import { fitsAge, weeklyLoad } from "@/lib/therapist/conversation";
import { byConversationNumber } from "@/lib/therapist/library";

/** Trimmed exercise row — the builder never needs the content payload. */
export interface LibraryItem {
  id: string;
  title: string;
  domain: ExerciseDomain;
  difficulty: number;
  duration_minutes: number;
  age_min: number;
  age_max: number;
  summary: string;
  is_builtin: boolean;
  /** conversation exercises have no support level (the player does not vary by it) */
  kind: "conversation" | "exercise";
  area: Area | null;
  /** "cv-06" for conversation exercises (sort key); optional so older callers still type-check */
  slug?: string | null;
  /** questions (conversation) or tasks (other types); 0 = unknown */
  count: number;
}

interface DraftItem extends PlanItemInput {
  key: number;
}

const SUPPORT_LEVELS = [1, 2, 3] as const;

export default function PlanBuilder({
  childId,
  childName,
  library,
  initialTitle,
  initialNote,
  initialItems,
  defaultAge = "all",
  templates = [],
}: {
  childId: string;
  childName: string;
  library: LibraryItem[];
  initialTitle: string;
  initialNote: string;
  initialItems: PlanItemInput[];
  /** the child's age when 4–12, otherwise "all" */
  defaultAge?: AgeFilter;
  templates?: (PlanTemplateRow & { parsedItems: TemplateItem[] })[];
}) {
  const t = useTranslations("therapist.builder");
  const tt = useTranslations("evTherapist.builder");
  const tl = useTranslations("therapist.library");
  const te = useTranslations("ev");
  const td = useTranslations("domains");
  const ts = useTranslations("therapist");

  const [title, setTitle] = useState(initialTitle);
  const [note, setNote] = useState(initialNote);
  const [items, setItems] = useState<DraftItem[]>(initialItems.map((item, i) => ({ ...item, key: i })));
  const [nextKey, setNextKey] = useState(initialItems.length);
  const [focus, setFocus] = useState<FocusFilter>("all");
  const [age, setAge] = useState<AgeFilter>(defaultAge);
  const [search, setSearch] = useState("");
  const [pane, setPane] = useState<"library" | "plan">("library");
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  const byId = useMemo(() => new Map(library.map((e) => [e.id, e])), [library]);
  const minutesById = useMemo(() => new Map(library.map((e) => [e.id, e.duration_minutes])), [library]);
  const hasConversation = library.some((e) => e.kind === "conversation");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return library.filter(
      (e) =>
        (focus === "all" || (focus === "conversation" ? e.kind === "conversation" : e.kind !== "conversation" && focusOf(e.domain) === focus)) &&
        (age === "all" || fitsAge(age, e.age_min, e.age_max)) &&
        (q === "" || e.title.toLowerCase().includes(q) || e.summary.toLowerCase().includes(q)),
    );
  }, [library, focus, age, search]);

  const conversation = useMemo(() => filtered.filter((e) => e.kind === "conversation").sort(byConversationNumber), [filtered]);
  const inPlan = (id: string) => items.some((i) => i.exerciseId === id);

  function toggle(id: string) {
    if (inPlan(id)) {
      setItems((prev) => prev.filter((i) => i.exerciseId !== id));
      return;
    }
    setItems((prev) => [...prev, { exerciseId: id, timesPerWeek: 2, supportLevel: 3, key: nextKey }]);
    setNextKey((k) => k + 1);
  }

  function move(index: number, dir: -1 | 1) {
    setItems((prev) => {
      const next = [...prev];
      const j = index + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[index], next[j]] = [next[j], next[index]];
      return next;
    });
  }

  function patch(index: number, changes: Partial<PlanItemInput>) {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...changes } : it)));
  }

  function publish() {
    setError(false);
    startTransition(async () => {
      try {
        const result = await publishPlanAction(
          childId,
          title,
          note,
          items.map(({ exerciseId, timesPerWeek, supportLevel }) => ({ exerciseId, timesPerWeek, supportLevel })),
        );
        if (result?.error) setError(true);
      } catch (e) {
        // The action ends in redirect(); let Next handle that navigation.
        unstable_rethrow(e);
        setError(true);
      }
    });
  }

  const load = weeklyLoad(items, minutesById);
  const canPublish = items.length > 0 && title.trim() !== "";

  const meta = (e: LibraryItem) =>
    e.kind === "conversation"
      ? [
          e.area ? te(`area.${e.area}.name`) : null,
          te("exercise.ages", { min: e.age_min, max: e.age_max }),
          e.count > 0 ? te("count.questions", { n: e.count }) : null,
          te("common.minutes", { n: e.duration_minutes }),
        ]
      : [
          te("exercise.ages", { min: e.age_min, max: e.age_max }),
          tt("levelN", { n: e.difficulty }),
          e.count > 0 ? tt("tasksN", { n: e.count }) : null,
          te("common.minutes", { n: e.duration_minutes }),
        ];

  const row = (e: LibraryItem) => {
    const added = inPlan(e.id);
    return (
      <li key={e.id} className="tp-lib-row">
        <span className="tp-lib-row__text">
          <span className="tp-lib-row__title">
            {e.title}
            {e.kind === "conversation" && <Tag className="tp-tag">{tt("tagConversation")}</Tag>}
            {!e.is_builtin && <Tag className="tp-tag">{t("custom")}</Tag>}
          </span>
          <span className="tp-lib-row__meta">{meta(e).filter(Boolean).join(" · ")}</span>
        </span>
        <button
          type="button"
          className={["tp-add", added && "is-added"].filter(Boolean).join(" ")}
          aria-pressed={added}
          aria-label={added ? tt("removeFromPlan", { title: e.title }) : tt("addToPlan", { title: e.title })}
          onClick={() => toggle(e.id)}
        >
          <Icon name={added ? "tick" : "plus"} size={20} />
        </button>
      </li>
    );
  };

  return (
    <div className="tp-builder" data-pane={pane}>
      <PageHeader
        back={{ href: `/therapist/families/${childId}`, label: childName }}
        title={tt("title", { name: childName })}
        lede={t("pageLead")}
        actions={
          <TemplatesMenu
            templates={templates}
            currentItems={items.map(({ exerciseId, timesPerWeek, supportLevel }) => ({ exerciseId, timesPerWeek, supportLevel }))}
            onApply={(tplItems) => {
              setItems(
                tplItems
                  // drop items whose exercise is no longer visible (deleted custom)
                  .filter((it) => byId.has(it.exerciseId))
                  .map((it, i) => ({ ...it, key: nextKey + i })),
              );
              setNextKey((k) => k + tplItems.length);
            }}
          />
        }
      />

      <Segmented
        name="builder-pane"
        label={tt("paneSwitch")}
        value={pane}
        onChange={setPane}
        className="tp-builder__switch"
        options={[
          { value: "library", label: t("libraryPane") },
          { value: "plan", label: tt("planTab", { n: items.length }) },
        ]}
      />

      <div className="tp-builder__panes">
        {/* ------- library pane ------- */}
        <section className="tp-pane tp-pane--library" aria-labelledby="bld-lib">
          <div className="tp-pane__head">
            <h2 id="bld-lib" className="t-section">
              {t("libraryPane")}
            </h2>
            <span className="t-foot t-soft">{tl("count", { count: library.length })}</span>
          </div>
          <TextField
            label={t("searchPlaceholder")}
            hideLabel
            icon="search"
            type="search"
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <CategoryFilter focus={focus} setFocus={setFocus} age={age} setAge={setAge} withConversation={hasConversation} />
          <p className="visually-hidden" role="status" aria-live="polite">
            {tl("count", { count: filtered.length })}
          </p>

          {filtered.length === 0 && <EmptyState icon="search" title={tl("noResults")} />}

          {conversation.length > 0 && (
            <>
              <DayHeader as="h3">{`${tt("conversationGroup")} · ${conversation.length}`}</DayHeader>
              <Group list className="tp-lib-group">
                {conversation.map(row)}
              </Group>
            </>
          )}
          {DOMAINS.map((domain) => {
            const rows = filtered.filter((e) => e.kind !== "conversation" && e.domain === domain);
            if (rows.length === 0) return null;
            return (
              <div key={domain}>
                <DayHeader as="h3">{`${td(domain)} · ${rows.length}`}</DayHeader>
                <Group list className="tp-lib-group">
                  {rows.map(row)}
                </Group>
              </div>
            );
          })}
        </section>

        {/* ------- plan pane ------- */}
        <section className="tp-pane tp-pane--plan" aria-labelledby="bld-plan">
          <div className="tp-pane__head">
            <h2 id="bld-plan" className="t-section">
              {tt("planPane")}
            </h2>
            <span className="t-foot t-soft" aria-live="polite">
              {te("count.exercises", { n: items.length })}
            </span>
          </div>

          <div className="group tp-plan-meta">
            <TextField label={t("titleLabel")} value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
            <TextArea
              label={t("noteLabel")}
              rows={3}
              maxLength={2000}
              placeholder={t("notePlaceholder")}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {items.length === 0 ? (
            <div className="group tp-plan-empty">
              <EmptyState icon="calendar" title={tt("emptyTitle")} body={tt("emptyBody")} />
            </div>
          ) : (
            <ul className="group group--dividers tp-plan-items" aria-label={tt("planPane")}>
              {items.map((item, i) => {
                const ex = byId.get(item.exerciseId);
                if (!ex) return null;
                const conv = ex.kind === "conversation";
                return (
                  <li key={item.key} className="tp-plan-item">
                    <div className="tp-plan-item__top">
                      <span className="tp-plan-item__move">
                        <button type="button" aria-label={t("moveUp")} aria-disabled={i === 0 || undefined} onClick={() => i > 0 && move(i, -1)}>
                          <Icon name="chevron-up" size={18} />
                        </button>
                        <button
                          type="button"
                          aria-label={t("moveDown")}
                          aria-disabled={i === items.length - 1 || undefined}
                          onClick={() => i < items.length - 1 && move(i, 1)}
                        >
                          <Icon name="chevron-down" size={18} />
                        </button>
                      </span>
                      <span className="tp-plan-item__text">
                        <span className="tp-plan-item__title">{ex.title}</span>
                        <span className="tp-plan-item__meta">
                          {conv && ex.area
                            ? `${tt("tagConversation")} · ${te(`area.${ex.area}.name`)} · ${te("common.minutes", { n: ex.duration_minutes })}`
                            : `${td(ex.domain)} · ${te("common.minutes", { n: ex.duration_minutes })}`}
                        </span>
                      </span>
                      <button
                        type="button"
                        className="tp-plan-item__remove"
                        aria-label={`${t("remove")}: ${ex.title}`}
                        onClick={() => setItems((prev) => prev.filter((_, j) => j !== i))}
                      >
                        <Icon name="close" size={20} />
                      </button>
                    </div>
                    <div className="tp-plan-item__ctl">
                      <span className="tp-plan-item__times">
                        <Stepper
                          value={item.timesPerWeek}
                          min={1}
                          max={7}
                          label={`${t("perWeek")}: ${ex.title}`}
                          decreaseLabel={te("stepper.decrease")}
                          increaseLabel={te("stepper.increase")}
                          onChange={(n) => patch(i, { timesPerWeek: n })}
                        />
                        <span className="t-foot t-soft">{tt("perWeekShort")}</span>
                      </span>
                      {conv ? (
                        <span className="tp-plan-item__nosupport t-foot t-soft">{tt("noSupport")}</span>
                      ) : (
                        <Segmented
                          name={`support-${item.key}`}
                          label={`${t("support")}: ${ex.title}`}
                          value={String(item.supportLevel) as "1" | "2" | "3"}
                          onChange={(v) => patch(i, { supportLevel: Number(v) })}
                          options={SUPPORT_LEVELS.map((n) => {
                            const l = ts(`supportShort.${n}`);
                            return { value: String(n) as "1" | "2" | "3", label: l.charAt(0).toLocaleUpperCase() + l.slice(1) };
                          })}
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="tp-plan-foot">
            <div className="tp-plan-foot__text t-foot t-soft">
              <p>{load.count > 0 ? tt("load", { count: load.count, minutes: load.minutes }) : tt("loadNone")}</p>
              <p>{t("publishHint")}</p>
            </div>
            <Button size="compact" block={false} onClick={publish} disabled={!canPublish} busy={pending}>
              {pending ? t("publishing") : t("publish")}
            </Button>
          </div>
          {error && <FieldError>{t("publishError")}</FieldError>}
        </section>
      </div>
    </div>
  );
}
