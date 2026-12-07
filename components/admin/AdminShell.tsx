import Link from "next/link";
import { signOutAction } from "@/lib/auth/actions";
import { BrandMark } from "@/components/v2/BrandMark";
import { AdminNav } from "./AdminNav";

/** Top bar of the console: "Evolvea · Konzola", the three sections, the signed-in e-mail and sign-out. */
export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  return (
    <div className="adm">
      <header className="adm-top">
        <div className="adm-top__in">
          <Link href="/admin" className="adm-brand">
            <BrandMark />
            <span>Evolvea <span className="adm-brand__sep">·</span> Konzola</span>
          </Link>
          <AdminNav />
          <div className="adm-who">
            <span className="adm-who__mail" title={email}>{email}</span>
            <form action={signOutAction}>
              <button type="submit" className="adm-btn adm-btn--quiet">Odhlásiť sa</button>
            </form>
          </div>
        </div>
      </header>
      <main id="main" className="adm-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
