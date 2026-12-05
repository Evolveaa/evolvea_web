import { getTranslations } from "next-intl/server";
import type { FeaturedSource, HomeSource, SourceKind } from "@/lib/home/sources";

const LABEL: Record<SourceKind, "study" | "report" | "book"> = {
  article: "study",
  chapter: "study",
  report: "report",
  book: "book",
};

export function ArrowUR({ size = 12 }: { size?: number }) {
  return (
    <svg className="hm-ur" width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3.5 8.5 8.5 3.5M4.2 3.5h4.3v4.3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Research strip: four cards (author · year, one modest claim, a link that opens
 * the exact work) and the full list of sources below. Only the link is clickable
 * (the card is not), and a source without a verified link is shown without one.
 */
export default async function SourceCards({ featured, all }: { featured: FeaturedSource[]; all: HomeSource[] }) {
  const t = await getTranslations("evHome");
  const newTab = t("res.newTab");
  return (
    <>
      <ul className="hm-srcs">
        {featured.map((s, i) => {
          const label = t(`res.${LABEL[s.kind]}`);
          return (
            <li className="hm-srccard" key={s.key} data-r={i}>
              <p className="hm-src-meta">
                {s.authors} · {s.year}
              </p>
              <p className="hm-src-claim hm-serif">{t(`res.c.${s.claim}`)}</p>
              {s.url ? (
                <a
                  className="hm-src-link"
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${label}: ${s.authors} ${s.year} ${newTab}`}
                >
                  {label}
                  <ArrowUR />
                </a>
              ) : null}
            </li>
          );
        })}
      </ul>
      <details className="hm-refs" data-r="0">
        <summary>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          {t("res.all", { n: all.length })}
        </summary>
        <ol>
          {all.map((s) => (
            <li key={s.key}>
              {s.citation}
              {s.url ? (
                <>
                  {" "}
                  <a href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${s.authors} ${s.year} ${newTab}`}>
                    ↗
                  </a>
                </>
              ) : null}
            </li>
          ))}
        </ol>
      </details>
    </>
  );
}
