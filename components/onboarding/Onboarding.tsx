"use client";

import "@/styles/ds/screens/onboarding.css";
import { useEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, FieldError, IconButton, TextField, showToast } from "@/components/ds";
import { TrustLine } from "@/components/parent/Trust";
import { BrandMark, MethodPictogram, V2Icon, type MethodArtName } from "@/components/v2";
import { OnboardingScene } from "./Scene";
import RedeemInviteForm from "@/components/app/RedeemInviteForm";
import { signOutAction } from "@/lib/auth/actions";
import { MAX_NAME_LENGTH, ONBOARDING_AGES, birthYearForAge, normalizeChildName } from "@/lib/onboarding/child";
import { addOwnChildAction } from "@/lib/parent/profile-actions";

export type OnboardingView = 1 | 2 | 3 | "code";

const TOTAL = 3;
const PICTOGRAMS: { art: MethodArtName; key: "stepRead" | "stepAsk" | "stepTap" | "stepSay" }[] = [
  { art: "read", key: "stepRead" },
  { art: "ask", key: "stepAsk" },
  { art: "tap", key: "stepTap" },
  { art: "say", key: "stepSay" },
];
const ERRORS: Record<string, true> = { too_many_children: true, only_parent: true, unknown: true };

/**
 * Onboarding of a signed-in parent without any child (Design v2 SPEC §4 Onboarding, mockup f=onb). Three steps next to
 * one calm picture of a parent and a child: 1 what Evolvea is (headline, one sentence, the trust line) · 2 how an
 * evening goes (4 pictograms) · 3 the child (first name, optional, "napr. Miško"; age 6–12 as one row of seven equal
 * pills; "Začať" stays enabled and points at the age when it is missing) → `create_own_child` (addOwnChildAction, shared with Profil), then home. A speech therapist is
 * optional (B2C), so the secondary path "Mám kód od logopéda" (the therapist's code creates the child, `redeem_invite`)
 * is ONE quiet link on step 3 only, where the child would otherwise be created. Nothing moves by itself; every step
 * is the parent's tap. `initialView` and `dry` are only for the QA preview route: `dry` calls nothing.
 */
export function Onboarding({
  initialView = 1,
  dry = false,
  therapistCode = false,
}: {
  initialView?: OnboardingView;
  dry?: boolean;
  /** therapist features on (lib/therapist.ts): step 3 offers "Mám kód od logopéda"; off = purely B2C, no code path */
  therapistCode?: boolean;
}) {
  const t = useTranslations("evV2.onb");
  const ta = useTranslations("ev.app");
  const router = useRouter();
  const [view, setView] = useState<OnboardingView>(initialView);
  const [name, setName] = useState("");
  const [age, setAge] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needAge, setNeedAge] = useState(false);
  const agesRef = useRef<HTMLDivElement>(null);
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

  const step = view === "code" ? 3 : view;
  const goHome = () => {
    router.replace("/app");
    router.refresh();
  };
  const back = () => setView(view === "code" ? 3 : view === 3 ? 2 : 1);

  const create = () => {
    const birthYear = birthYearForAge(age);
    if (birthYear === null) {
      // nothing picked: say what is missing and bring the parent to the ages, instead of a silent grey button
      setNeedAge(true);
      (agesRef.current?.firstElementChild as HTMLElement | null)?.focus();
      return;
    }
    setError(null);
    if (dry) {
      showToast("QA preview: nothing was saved.");
      return;
    }
    startTransition(async () => {
      const res = await addOwnChildAction({ name: normalizeChildName(name, t("defaultName")), birthYear });
      if (res.ok) goHome();
      else setError(res.error in ERRORS ? res.error : "unknown");
    });
  };

  /** a small footer link (never the top-right action of a brand-new account) */
  const signOut = (
    <form action={signOutAction} className="v2-onb__so-wrap">
      <button type="submit" className="v2-onb__so">
        {t("signOut")}
      </button>
    </form>
  );

  const ageKeys = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = ONBOARDING_AGES[(i + d + ONBOARDING_AGES.length) % ONBOARDING_AGES.length];
    setAge(next);
    (e.currentTarget.parentElement?.children[ONBOARDING_AGES.indexOf(next)] as HTMLElement | undefined)?.focus();
  };

  const titleKey = view === "code" ? "codeTitle" : (`title${view}` as "title1" | "title2" | "title3");
  const leadKey = view === "code" ? "codeLead" : (`lead${view}` as "lead1" | "lead2" | "lead3");

  return (
    <div className="v2-onb" data-view={view}>
      <div className="v2-onb__panel" aria-hidden="true">
        <OnboardingScene className="v2-onb__scene" />
      </div>

      <div className="v2-onb__side">
        <div className="v2-onb__top">
          {view !== 1 ? <IconButton icon="chevron-left" label={t("back")} onClick={back} /> : <BrandMark name={ta("name")} />}
        </div>

        <main id="onb-main" className="v2-onb__copy">
          <p className="visually-hidden" aria-live="polite">
            {t("stepAria", { n: step })}
          </p>
          {view === 1 && <p className="v2-kicker">{t("kicker")}</p>}
          <h1 className="v2-d-xl v2-onb__h1" tabIndex={-1} ref={headingRef}>
            {view === 1 ? t("title1") : t(titleKey)}
          </h1>
          <p className="v2-onb__lede">{view === 1 ? t("lead1") : t(leadKey)}</p>

          {view === 1 && <TrustLine className="v2-onb__trust" />}

          {view === 2 && (
            <ol className="v2-onb__steps">
              {PICTOGRAMS.map((p) => (
                <li key={p.art}>
                  <MethodPictogram name={p.art} />
                  <span>{t(p.key)}</span>
                </li>
              ))}
            </ol>
          )}

          {view === 3 && (
            <div className="v2-onb__form">
              <TextField
                label={t("nameLabel")}
                optional
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("namePlaceholder")}
                maxLength={MAX_NAME_LENGTH}
                autoComplete="off"
                enterKeyHint="done"
              />
              <div role="radiogroup" aria-labelledby="onb-age-label" className={["v2-onb__agegroup", needAge && age === null && "v2-onb__agegroup--need"].filter(Boolean).join(" ")}>
                <p id="onb-age-label" className="v2-onb__fieldlabel">
                  {t("ageLabel")}
                </p>
                <div className="v2-onb__ages" ref={agesRef}>
                  {ONBOARDING_AGES.map((a, i) => (
                    <button
                      key={a}
                      type="button"
                      role="radio"
                      aria-checked={age === a}
                      aria-label={t("ageOption", { n: a })}
                      tabIndex={age === a || (age === null && i === 0) ? 0 : -1}
                      className={["v2-chip", "v2-onb__age", age === a && "v2-chip--on"].filter(Boolean).join(" ")}
                      onClick={() => {
                        setAge(a);
                        setNeedAge(false);
                      }}
                      onKeyDown={(e) => ageKeys(e, i)}
                    >
                      <span className="v2-num" aria-hidden="true">
                        {a}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              {needAge && age === null && <FieldError>{t("ageNeeded")}</FieldError>}
              {error && <FieldError>{t(`errors.${error}` as "errors.unknown")}</FieldError>}
            </div>
          )}

          {view === "code" && therapistCode && (
            <RedeemInviteForm
              variant="screen"
              dry={dry}
              onLinked={dry ? () => showToast("QA preview: nothing was linked.") : goHome}
              footer={
                <button type="button" className="v2-onb__textbtn" onClick={() => setView(3)}>
                  {t("codeBack")}
                </button>
              }
            />
          )}
        </main>

        {view !== "code" && (
          <div className="v2-onb__foot">
            {view === 3 ? (
              <Button onClick={create} busy={pending}>
                {pending ? t("starting") : t("start")}
              </Button>
            ) : (
              <Button onClick={() => setView(view === 1 ? 2 : 3)}>
                {t("continue")} <V2Icon name="arrowR" />
              </Button>
            )}
            <div className="v2-onb__frow">
              <div className="v2-onb__dots" role="img" aria-label={t("stepAria", { n: step })}>
                {Array.from({ length: TOTAL }, (_, i) => (
                  <i key={i} className={i + 1 === step ? "v2-onb__dot--on" : undefined} />
                ))}
                <span className="v2-onb__cap">{t("stepOf", { n: step })}</span>
              </div>
              {view !== 1 && (
                <p className="v2-onb__safe">
                  <V2Icon name="lock" size="xs" />
                  {t("privacy")}
                </p>
              )}
            </div>
            {view === 3 && therapistCode && (
              <button type="button" className="v2-onb__textbtn" onClick={() => setView("code")}>
                {t("haveCode")}
              </button>
            )}
          </div>
        )}

        <div className="v2-onb__bottom">{signOut}</div>
      </div>
    </div>
  );
}
