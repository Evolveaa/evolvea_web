import { requireAdmin, loadUsers } from "@/lib/admin/data";
import { formatDateRel, isTestEmail, parsePage, parseQuery, pageCount } from "@/lib/admin/format";
import { Pager } from "@/components/admin/Pager";
import { SearchForm } from "@/components/admin/SearchForm";

export const dynamic = "force-dynamic";
const BASE = "/admin/pouzivatelia";
const ROLE: Record<string, string> = { parent: "Rodič", therapist: "Logopéd" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; strana?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = parseQuery(sp.q);
  let page = parsePage(sp.strana);
  let { rows, total } = await loadUsers(q, page);
  if (rows.length === 0 && page > 1) {
    page = pageCount(total || 1);
    ({ rows, total } = await loadUsers(q, page));
  }

  const chips = (r: (typeof rows)[number]) => (
    <>
      {r.is_admin ? <span className="ap-adm-chip ap-adm-chip--admin">admin</span> : null}
      {isTestEmail(r.email) ? <span className="ap-adm-chip">test</span> : null}
    </>
  );

  return (
    <>
      <div className="ap-adm-head">
        <div>
          <h1 className="ap-adm-h1">Účty</h1>
          <p className="ap-adm-cap">{q ? `Nájdených ${total} pre „${q}“` : `Spolu ${total}`}</p>
        </div>
      </div>

      <SearchForm action={BASE} q={q} placeholder="Hľadať podľa e-mailu alebo mena" label="Hľadať účty podľa e-mailu alebo mena" />

      {rows.length === 0 ? (
        <p className="ap-adm-empty ap-adm-card">{q ? "Nič sme nenašli." : "Zatiaľ nie sú žiadne účty."}</p>
      ) : (
        <>
          <div className="ap-adm-tablewrap">
            <table className="ap-adm-table">
              <thead>
                <tr>
                  <th scope="col">E-mail</th>
                  <th scope="col">Rola</th>
                  <th scope="col">Meno</th>
                  <th scope="col">Vytvorený</th>
                  <th scope="col">Posledné prihlásenie</th>
                  <th scope="col" className="is-num">Deti</th>
                  <th scope="col" className="is-num">Dokončené rozhovory</th>
                  <th scope="col">Posledný rozhovor</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="is-email">{r.email ?? "—"}{chips(r)}</td>
                    <td className="is-nowrap">{ROLE[r.role] ?? r.role}</td>
                    <td>{r.full_name || "—"}</td>
                    <td className="is-nowrap">{formatDateRel(r.created_at)}</td>
                    <td className="is-nowrap">{formatDateRel(r.last_sign_in_at)}</td>
                    <td className="is-num">{r.children}</td>
                    <td className="is-num">{r.sessions_done}</td>
                    <td className="is-nowrap">{formatDateRel(r.last_session_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="ap-adm-cards">
            {rows.map((r) => (
              <li key={r.id} className="ap-adm-card ap-adm-rc">
                <div className="ap-adm-rc__t">{r.email ?? "—"}{chips(r)}</div>
                <dl className="ap-adm-rc__d">
                  <div><dt>Rola</dt><dd>{ROLE[r.role] ?? r.role}</dd></div>
                  <div><dt>Meno</dt><dd>{r.full_name || "—"}</dd></div>
                  <div><dt>Vytvorený</dt><dd>{formatDateRel(r.created_at)}</dd></div>
                  <div><dt>Posledné prihlásenie</dt><dd>{formatDateRel(r.last_sign_in_at)}</dd></div>
                  <div><dt>Deti</dt><dd>{r.children}</dd></div>
                  <div><dt>Dokončené rozhovory</dt><dd>{r.sessions_done}</dd></div>
                  <div><dt>Posledný rozhovor</dt><dd>{formatDateRel(r.last_session_at)}</dd></div>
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
