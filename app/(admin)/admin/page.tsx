import Link from "next/link";
import { requireAdmin, loadOverview, loadWaitlist, loadAllUsers } from "@/lib/admin/data";
import { formatDateRel, formatSource, isTestEmail } from "@/lib/admin/format";
import { SignupChart } from "@/components/admin/SignupChart";

export const dynamic = "force-dynamic";

function Tile({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="ap-adm-tile">
      <span className="ap-adm-tile__v">{value.toLocaleString("sk-SK")}</span>
      <span className="ap-adm-tile__l">{label}</span>
      {hint ? <span className="ap-adm-tile__h">{hint}</span> : null}
    </div>
  );
}

export default async function AdminOverviewPage() {
  await requireAdmin();
  const [o, latest, users] = await Promise.all([loadOverview(), loadWaitlist("", 1, 5), loadAllUsers()]);
  const test = users.filter((u) => isTestEmail(u.email));
  // children and sessions belong to exactly one parent: count only parent accounts (a therapist row would count them again)
  const testParentRows = test.filter((u) => u.role === "parent");
  const testParents = testParentRows.length;
  const testChildren = testParentRows.reduce((a, u) => a + Number(u.children || 0), 0);
  const testSessions = testParentRows.reduce((a, u) => a + Number(u.sessions_done || 0), 0);
  const referredShare = o.waitlist_total > 0 ? Math.round((o.waitlist_referred / o.waitlist_total) * 100) : 0;

  return (
    <>
      <h1 className="ap-adm-h1">Prehľad</h1>

      <section aria-labelledby="ap-adm-wl">
        <h2 id="ap-adm-wl" className="ap-adm-h2">Čakacia listina</h2>
        <div className="ap-adm-tiles">
          <Tile label="Spolu" value={o.waitlist_total} />
          <Tile label="Dnes" value={o.waitlist_today} />
          <Tile label="Za 7 dní" value={o.waitlist_7d} />
          <Tile label="Cez odporúčanie" value={o.waitlist_referred} hint={o.waitlist_total > 0 ? `${referredShare} % z listiny` : undefined} />
        </div>
      </section>

      <section aria-labelledby="ap-adm-chart" className="ap-adm-card">
        <h2 id="ap-adm-chart" className="ap-adm-h2">Zápisy do čakacej listiny za 30 dní</h2>
        <SignupChart data={o.waitlist_by_day ?? []} />
      </section>

      <section aria-labelledby="ap-adm-acc">
        <h2 id="ap-adm-acc" className="ap-adm-h2">Účty a rozhovory</h2>
        <div className="ap-adm-tiles">
          <Tile label="Rodičia" value={o.parents} />
          <Tile label="Deti" value={o.children} />
          <Tile label="Dokončené rozhovory spolu" value={o.sessions_done} />
          <Tile label="Dokončené rozhovory za 7 dní" value={o.sessions_7d} />
        </div>
        <p className="ap-adm-cap">
          Čísla zahŕňajú testovacie účty: rodičia {testParents} z {o.parents}, deti {testChildren} z {o.children}, dokončené rozhovory {testSessions} z {o.sessions_done}.
        </p>
        {o.therapists > 0 ? <p className="ap-adm-cap">Logopédi: {o.therapists}</p> : null}
      </section>

      <section aria-labelledby="ap-adm-last" className="ap-adm-card">
        <div className="ap-adm-card__h">
          <h2 id="ap-adm-last" className="ap-adm-h2">Najnovšie zápisy do čakacej listiny</h2>
          <Link href="/admin/cakacia-listina" className="ap-adm-link">Celá čakacia listina →</Link>
        </div>
        {latest.rows.length === 0 ? (
          <p className="ap-adm-empty">Zatiaľ sa nikto nezapísal.</p>
        ) : (
          <ul className="ap-adm-list">
            {latest.rows.map((r) => (
              <li key={r.email} className="ap-adm-list__i">
                <span className="ap-adm-list__main">
                  {r.email}
                  {isTestEmail(r.email) ? <span className="ap-adm-chip">test</span> : null}
                </span>
                <span className="ap-adm-list__sub">{formatDateRel(r.created_at)} · {formatSource(r.source)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
