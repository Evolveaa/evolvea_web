import Link from "next/link";
import { listHref, pageCount, rangeLabel } from "@/lib/admin/format";

export function Pager({ base, q, page, total }: { base: string; q: string; page: number; total: number }) {
  const pages = pageCount(total);
  return (
    <nav className="adm-pager" aria-label="Stránkovanie">
      <span className="adm-pager__range">{rangeLabel(page, total)}</span>
      <span className="adm-pager__btns">
        {page > 1 ? (
          <Link className="adm-btn" href={listHref(base, { q, strana: page - 1 })} rel="prev">← Novšie</Link>
        ) : (
          <span className="adm-btn is-off" aria-disabled="true">← Novšie</span>
        )}
        <span className="adm-pager__n">Strana {page} z {pages}</span>
        {page < pages ? (
          <Link className="adm-btn" href={listHref(base, { q, strana: page + 1 })} rel="next">Staršie →</Link>
        ) : (
          <span className="adm-btn is-off" aria-disabled="true">Staršie →</span>
        )}
      </span>
    </nav>
  );
}
