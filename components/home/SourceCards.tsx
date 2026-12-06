import { getTranslations } from "next-intl/server";
import type { HomeSource } from "@/lib/home/sources";

export function ArrowUR({ size = 12 }: { size?: number }) {
  return (
    <svg className="hm-ur" width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3.5 8.5 8.5 3.5M4.2 3.5h4.3v4.3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * "All sources (13)": the full list of works under "Why it works", each with a
 * link that opens the exact work (a source without a verified link has none).
 */
export default async function AllSources({ all }: { all: HomeSource[] }) {
  const t = await getTranslations("evHome");
  const newTab = t("res.newTab");
  return (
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
  );
}
