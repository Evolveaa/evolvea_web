import { requireAdmin, loadWaitlist } from "@/lib/admin/data";
import { formatDateTime, formatSource, isTestEmail, parsePage, parseQuery, pageCount } from "@/lib/admin/format";
import { CopyEmails } from "@/components/admin/CopyEmails";
import { Pager } from "@/components/admin/Pager";
import { SearchForm } from "@/components/admin/SearchForm";

export const dynamic = "force-dynamic";
const BASE = "/admin/cakacia-listina";

export default async function WaitlistPage({ searchParams }: { searchParams: Promise<{ q?: string; strana?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = parseQuery(sp.q);
  let page = parsePage(sp.strana);
  let { rows, total } = await loadWaitlist(q, page);
  if (rows.length === 0 && page > 1) {
    page = pageCount(total || 1);
    ({ rows, total } = await loadWaitlist(q, page));
  }
  const exportQs = q ? `?q=${encodeURIComponent(q)}` : "";

  return (
    <>
      <div className="adm-head">
        <div>
          <h1 className="adm-h1">Čakacia listina</h1>
          <p className="adm-cap">
            {q ? `Nájdených ${total} pre „${q}“` : `Spolu ${total}`}
          </p>
        </div>
        <div className="adm-actions">
          <CopyEmails q={q} count={total} />
          <a className="adm-btn" href={`${BASE}/export${exportQs}`} download>Stiahnuť CSV</a>
        </div>
      </div>

      <SearchForm action={BASE} q={q} placeholder="Hľadať podľa e-mailu" label="Hľadať v čakacej listine podľa e-mailu" />

      {rows.length === 0 ? (
        <p className="adm-empty adm-card">{q ? "Nič sme nenašli." : "Čakacia listina je zatiaľ prázdna."}</p>
      ) : (
        <>
          <div className="adm-tablewrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th scope="col">E-mail</th>
                  <th scope="col">Dátum a čas</th>
                  <th scope="col">Jazyk</th>
                  <th scope="col">Odkiaľ</th>
                  <th scope="col">Pozval ho</th>
                  <th scope="col" className="is-num">Pozvaní</th>
                  <th scope="col">Kód</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.email}>
                    <td className="is-email">
                      {r.email}
                      {isTestEmail(r.email) ? <span className="adm-chip">test</span> : null}
                    </td>
                    <td className="is-nowrap">{formatDateTime(r.created_at)}</td>
                    <td>{r.locale ?? "—"}</td>
                    <td>{formatSource(r.source)}</td>
                    <td>{r.referrer_email ?? "—"}</td>
                    <td className="is-num">{r.referrals}</td>
                    <td className="adm-mono">{r.code ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="adm-cards">
            {rows.map((r) => (
              <li key={r.email} className="adm-card adm-rc">
                <div className="adm-rc__t">
                  {r.email}
                  {isTestEmail(r.email) ? <span className="adm-chip">test</span> : null}
                </div>
                <dl className="adm-rc__d">
                  <div><dt>Dátum a čas</dt><dd>{formatDateTime(r.created_at)}</dd></div>
                  <div><dt>Jazyk</dt><dd>{r.locale ?? "—"}</dd></div>
                  <div><dt>Odkiaľ</dt><dd>{formatSource(r.source)}</dd></div>
                  <div><dt>Pozval ho</dt><dd>{r.referrer_email ?? "—"}</dd></div>
                  <div><dt>Pozvaní</dt><dd>{r.referrals}</dd></div>
                  <div><dt>Kód</dt><dd className="adm-mono">{r.code ?? "—"}</dd></div>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}

      <Pager base={BASE} q={q} page={page} total={total} />
    </>
  );
}
