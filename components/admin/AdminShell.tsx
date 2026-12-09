import Link from "next/link";
import { AppIcon } from "@/components/ios/auth";
import { signOutAction } from "@/lib/auth/actions";
import { AdminNav } from "./AdminNav";

/**
 * Frame of the console (macOS look): a quiet sidebar with the app icon, "Evolvea / Konzola", the three sections and the
 * signed-in e-mail with sign-out at its foot; the content on white. Under 900 px the sidebar becomes a top block.
 */
export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  return (
    <div className="ap-adm">
      <a className="ap-skip" href="#main">
        Preskočiť na obsah
      </a>
      <aside className="ap-adm-side">
        <Link href="/admin" className="ap-adm-brand">
          <AppIcon size={28} />
          <span>
            <b>Evolvea</b>
            <small>Konzola</small>
          </span>
        </Link>
        <AdminNav />
        <div className="ap-adm-who">
          <span className="ap-adm-who__mail" title={email}>
            {email}
          </span>
          <form action={signOutAction}>
            <button type="submit" className="ap-adm-quiet">
              Odhlásiť sa
            </button>
          </form>
        </div>
      </aside>
      <main id="main" className="ap-adm-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
