import Image from "next/image";
import Link from "next/link";
import type { InputHTMLAttributes, ReactNode } from "react";
import { Ic } from "./ui";

/** The Evolvea app icon (the same artwork as the iOS/Android icon), 76 pt, radius 18. */
export function AppIcon({ size = 76 }: { size?: number }) {
  return <Image src="/apple-touch-icon.png" alt="" width={size} height={size} priority className="ap-appicon" style={{ width: size, height: size, borderRadius: Math.round(size * 0.237) }} />;
}

/** One cell of an inset group, the iOS "label | value" cell: a visible label on the left, the field on the right. */
export function AuthField({
  label,
  error,
  ...input
}: { label: string; error?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="ap-field">
      <span className="ap-field__l">{label}</span>
      <input {...input} aria-invalid={error || undefined} />
    </label>
  );
}

/** Red 13 pt line under a group. */
export function FieldFoot({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p id={id} className="ap-gf ap-field-err" role="alert">
      {children}
    </p>
  );
}

/** Back link in the nav bar: a chevron and the name of the screen it returns to. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <div className="ap-nav ap-auth-back">
      <Link href={href} className="ap-back">
        <Ic.chevL />
        {children}
      </Link>
    </div>
  );
}
