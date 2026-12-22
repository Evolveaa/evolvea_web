"use client";

import { useEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { showToast } from "@/components/ds/Toasts";
import { AppIcon, FieldFoot } from "@/components/ios/auth";
import { Ic } from "@/components/ios/ui";
import { signOutAction } from "@/lib/auth/actions";
import { MAX_NAME_LENGTH, ONBOARDING_AGES, birthYearForAge, normalizeChildName } from "@/lib/onboarding/child";
import { addOwnChildAction } from "@/lib/parent/profile-actions";

export type OnboardingView = "welcome" | "child";

const ERRORS: Record<string, true> = { too_many_children: true, only_parent: true, unknown: true };

const WELCOME: { key: "w1" | "w2" | "w3" | "w4"; icon: React.ReactNode }[] = [
  { key: "w1", icon: <Ic.book size={30} /> },
  {
    key: "w2",
    icon: (
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 3.5h14A2.5 2.5 0 0121.5 6v9a2.5 2.5 0 01-2.5 2.5h-7.2L7 21v-3.5H5A2.5 2.5 0 012.5 15V6A2.5 2.5 0 015 3.5z" />
        <path d="M9.8 8.4a2.3 2.3 0 114 1.5c-.8.6-1.8 1-1.8 2.1" />
        <circle cx="12" cy="14.3" r=".4" fill="currentColor" />
      </svg>
    ),
  },
  {
    key: "w3",
    icon: (
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8.5 13V5.8a1.5 1.5 0 013 0V11m0-1.2V4.6a1.5 1.5 0 013 0V11m0-4.6a1.5 1.5 0 013 0v7.1c0 4-2.4 6.8-6 6.8-2.6 0-4-1.2-5.4-3.4l-2.3-3.7a1.5 1.5 0 012.5-1.6L8.5 15" />
      </svg>
    ),
  },
  { key: "w4", icon: <Ic.quote size={30} /> },
];

/**
 * Onboarding of a signed-in parent without any child (B2C): two screens, as in an iOS app. 1 "Vitajte v Evolvea": four
 * one-line rows and a "Pokračovať" button. 2 "Kto bude cvičiť?": first name (optional, "napr. Miško") and age 6–12 as a
 * segmented control; "Začať" stays disabled until an age is chosen → `create_own_child` (addOwnChildAction, shared with
 * Profil), then home. `initialView` and `dry` are only for the QA preview route: `dry` calls nothing.
 */
export function Onboarding({ initialView = "welcome", dry = false }: { initialView?: OnboardingView; dry?: boolean }) {
  const t = useTranslations("evV2.onb");
  const router = useRouter();
  const [view, setView] = useState<OnboardingView>(initialView);
  const [name, setName] = useState("");
  const [age, setAge] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [view]);

  const create = () => {
    const birthYear = birthYearForAge(age);
    if (birthYear === null || pending) return;
    setError(null);
    if (dry) {
      showToast("QA preview: nothing was saved.");
      return;
    }
    startTransition(async () => {
      const res = await addOwnChildAction({ name: normalizeChildName(name, t("defaultName")), birthYear });
      if (res.ok) {
        router.replace("/app");
        router.refresh();
      } else setError(res.error in ERRORS ? res.error : "unknown");
    });
  };

  const ageKeys = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const k = (i + d + ONBOARDING_AGES.length) % ONBOARDING_AGES.length;
    setAge(ONBOARDING_AGES[k]);
    (e.currentTarget.parentElement?.children[k] as HTMLElement | undefined)?.focus();
  };

  if (view === "welcome") {
    return (
      <div className="ap-auth ap-auth--plain">
        <main id="main" className="ap-auth-main" tabIndex={-1}>
          <div className="ap-auth-head" style={{ paddingTop: 40 }}>
            <AppIcon />
            <h1 className="ap-large" tabIndex={-1} ref={headingRef} style={{ marginTop: 22 }}>
              {t("welcome")}
            </h1>
          </div>
          <ul className="ap-welcome">
            {WELCOME.map((r) => (
              <li key={r.key}>
                <span className="ap-wi" aria-hidden="true">
                  {r.icon}
                </span>
                <span className="ap-headline">{t(r.key)}</span>
              </li>
            ))}
          </ul>
          <div className="ap-wizard-foot">
            <p className="ap-foot">{t("privacy")}</p>
            <button type="button" className="ap-btn" onClick={() => setView("child")}>
              {t("continue")}
            </button>
            <form action={signOutAction}>
              <button type="submit" className="ap-so">
                {t("signOut")}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="ap-auth">
      <main id="main" className="ap-auth-main" tabIndex={-1}>
        <div className="ap-nav ap-auth-back" style={{ marginTop: 6 }}>
          <button type="button" className="ap-back" onClick={() => setView("welcome")}>
            <Ic.chevL />
            {t("back")}
          </button>
        </div>
        <h1 className="ap-large ap-auth-title" tabIndex={-1} ref={headingRef}>
          {t("title3")}
        </h1>
        <div className="ap-sp-s" />

        <div className="ap-gh">{t("nameHeader")}</div>
        <div className="ap-group">
          <label className="ap-field">
            <span className="ap-vh">{t("nameLabel")}</span>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("namePlaceholder")} maxLength={MAX_NAME_LENGTH} autoComplete="off" enterKeyHint="done" onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
          </label>
        </div>

        <div className="ap-sp" />
        <div className="ap-gh" id="onb-age">
          {t("ageHeader")}
        </div>
        <div className="ap-seg" role="radiogroup" aria-labelledby="onb-age">
          {ONBOARDING_AGES.map((a, i) => (
            <button
              key={a}
              type="button"
              role="radio"
              aria-checked={age === a}
              aria-label={t("ageOption", { n: a })}
              tabIndex={age === a || (age === null && i === 0) ? 0 : -1}
              onClick={() => setAge(a)}
              onKeyDown={(e) => ageKeys(e, i)}
            >
              {a}
            </button>
          ))}
        </div>
        {error ? <FieldFoot>{t(`errors.${error}` as "errors.unknown")}</FieldFoot> : <p className="ap-gf">{t("foot3")}</p>}

        <div className="ap-wizard-foot">
          <button type="button" className="ap-btn" onClick={create} disabled={age === null || pending}>
            {pending ? t("starting") : t("start")}
          </button>
        </div>
      </main>
    </div>
  );
}
