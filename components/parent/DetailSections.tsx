import Link from "next/link";
import { useTranslations } from "next-intl";
import { AreaChip, AuthorChips, V2Icon, type V2IconName } from "@/components/v2";
import { SOURCE_YEAR, type SourceId } from "@/lib/conversation/sources";
import { METHOD_HREF } from "@/lib/v2/routes";

/** "Rozvíja": short skill tags (lib/conversation/skillTags.ts), at most 22 characters each. */
export function DetailSkills({ tags, lang }: { tags: readonly string[]; lang?: string }) {
  const t = useTranslations("evV2.detail");
  if (tags.length === 0) return null;
  return (
    <section className="v2d-block" aria-labelledby="v2d-skills">
      <h2 id="v2d-skills" className="v2-label">
        {t("skills")}
      </h2>
      <ul className="v2d-tags" lang={lang}>
        {tags.map((s) => (
          <li key={s}>
            <AreaChip label={s} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export interface BeforeStep {
  icon: V2IconName;
  key: "sit" | "pictures" | "hold" | "read" | "after";
}

/** "Pred začiatkom": three pictogram tiles, one short line each. */
export function DetailBefore({ steps }: { steps: readonly BeforeStep[] }) {
  const t = useTranslations("evV2.detail");
  return (
    <section className="v2d-block" aria-labelledby="v2d-before">
      <h2 id="v2d-before" className="v2-label">
        {t("before")}
      </h2>
      <ul className="v2d-before">
        {steps.map((s) => (
          <li key={s.key}>
            <V2Icon name={s.icon} size="l" />
            <span>{t(`steps.${s.key}`)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A closed card: the title row is the whole tap target (native <details>), nothing animates by itself. */
function Fold({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <details className={["v2d-fold", className].filter(Boolean).join(" ")}>
      <summary>
        <span className="v2-card-title">{title}</span>
        <V2Icon name="chevD" size="s" />
      </summary>
      <div className="v2d-fold__body">{children}</div>
    </details>
  );
}

/** "Pomôcky": only when the exercise needs something; closed (the text can be long). */
export function DetailMaterials({ text, lang }: { text: string; lang?: string }) {
  const t = useTranslations("evV2.detail");
  return (
    <section className="v2-card v2d-card">
      <Fold title={t("materials")}>
        <p className="v2-small" lang={lang}>
          {text}
        </p>
      </Fold>
    </section>
  );
}

/**
 * "Prečo to funguje": the closed card. The research paragraph is behind the title row; the sources are always
 * visible as author + year chips (only works from about.*.json), with the link to all of them.
 */
export function DetailWhy({ research, sources, sourceCount, lang }: { research: string; sources: readonly SourceId[]; sourceCount: number; lang?: string }) {
  const t = useTranslations("evV2.detail");
  const items = sources.map((id) => ({ author: t(`author.${id}`), year: SOURCE_YEAR[id], note: t(`note.${id}`) }));
  return (
    <section className="v2-card v2d-card v2d-why">
      <Fold title={t("why")}>
        <p className="v2-small" lang={lang}>
          {research}
        </p>
      </Fold>
      {items.length > 0 && <AuthorChips items={items} />}
      <Link href={METHOD_HREF} className="v2-link v2d-all">
        {t("allSources", { n: sourceCount })}
        <V2Icon name="chevR" />
      </Link>
    </section>
  );
}
