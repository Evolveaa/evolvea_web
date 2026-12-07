import Link from "next/link";

/** GET search box (?q=), works without JS. */
export function SearchForm({ action, q, placeholder, label }: { action: string; q: string; placeholder: string; label: string }) {
  return (
    <form className="adm-search" action={action} method="get" role="search">
      <label className="adm-sr" htmlFor="adm-q">{label}</label>
      <input id="adm-q" name="q" type="search" defaultValue={q} placeholder={placeholder} autoComplete="off" className="adm-input" />
      <button type="submit" className="adm-btn adm-btn--primary">Hľadať</button>
      {q ? <Link href={action} className="adm-btn adm-btn--quiet">Zrušiť</Link> : null}
    </form>
  );
}
