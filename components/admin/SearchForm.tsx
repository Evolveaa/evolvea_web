import Link from "next/link";

/** GET search box (?q=), works without JS: a 32 pt field with a magnifier, like a Finder search. */
export function SearchForm({ action, q, placeholder, label }: { action: string; q: string; placeholder: string; label: string }) {
  return (
    <form className="ap-adm-search" action={action} method="get" role="search">
      <label className="ap-adm-sr" htmlFor="ap-adm-q">
        {label}
      </label>
      <span className="ap-adm-field">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5" />
        </svg>
        <input id="ap-adm-q" name="q" type="search" defaultValue={q} placeholder={placeholder} autoComplete="off" className="ap-adm-input" />
      </span>
      <button type="submit" className="ap-adm-btn">
        Hľadať
      </button>
      {q ? (
        <Link href={action} className="ap-adm-quiet">
          Zrušiť
        </Link>
      ) : null}
    </form>
  );
}
