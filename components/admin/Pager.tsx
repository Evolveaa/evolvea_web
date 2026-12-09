import Link from "next/link";
import { listHref, pageCount, rangeLabel } from "@/lib/admin/format";

export function Pager({ base, q, page, total }: { base: string; q: string; page: number; total: number }) {
  const pages = pageCount(total);
  return (
    <nav className="ap-adm-pager" aria-label="Stránkovanie">
      <span className="ap-adm-pager__range">{rangeLabel(page, total)}</span>
      <span className="ap-adm-pager__btns">
        {page > 1 ? (
          <Link className="ap-adm-btn" href={listHref(base, { q, strana: page - 1 })} rel="prev">
            ← Novšie
          </Link>
        ) : (
          <span className="ap-adm-btn is-off" aria-disabled="true">
            ← Novšie
          </span>
        )}
        <span className="ap-adm-pager__n">
          Strana {page} z {pages}
        </span>
        {page < pages ? (
          <Link className="ap-adm-btn" href={listHref(base, { q, strana: page + 1 })} rel="next">
            Staršie →
          </Link>
        ) : (
          <span className="ap-adm-btn is-off" aria-disabled="true">
            Staršie →
          </span>
        )}
      </span>
    </nav>
  );
}
