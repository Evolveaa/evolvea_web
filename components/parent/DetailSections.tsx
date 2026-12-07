import { useTranslations } from "next-intl";
import { V2Icon, type V2IconName } from "@/components/v2";

export interface BeforeStep {
  icon: V2IconName;
  key: "sit" | "pictures" | "hold" | "read" | "after";
}

/** "Pred začiatkom": a plain three-line list (one small mark and one short line each), no boxes. */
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
            <V2Icon name={s.icon} size="s" />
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
