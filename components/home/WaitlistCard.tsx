"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode, type Ref } from "react";
import { useLocale, useTranslations } from "next-intl";
import { countForAge, shareUrl } from "@/lib/home/data";
import { INTEREST_KEYS, isValidEmail, normalizeEmail, suggestEmail } from "@/lib/waitlist/core";
import { md, withMail } from "./rich";

import { useWaitlist, type Placement } from "./WaitlistProvider";

const PRIVACY_HREF = "/sukromie";
const ICON = "/home/icon.svg";
const COLOR: Record<string, string> = {
  stories: "var(--c-stories)",
  logic: "var(--c-logic)",
  feelings: "var(--c-feelings)",
  sounds: "var(--c-sounds)",
  thinking: "var(--c-thinking)",
  slp: "#8C8A7E",
};

function ErrIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M8 4.5v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="11.3" r=".9" fill="currentColor" />
    </svg>
  );
}

const mask = (e: string) => {
  const [u, d] = e.split("@");
  return `${u.length <= 2 ? `${u[0]}•••` : `${u.slice(0, 2)}•••`}@${d}`;
};

type FormError = { kind: "empty" | "invalid" | "rate" | "unknown" } | { kind: "typo"; suggestion: string } | null;

/** "Did you mean **x**?" → the bold part becomes a button that accepts the suggestion. */
function typoLine(text: string, onPick: () => void): ReactNode[] {
  return text.split("**").map((part, i) =>
    i % 2 ? (
      <button key={i} type="button" className="hm-typo" onClick={onPick}>
        {part}
      </button>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

/**
 * One waiting-list card (the design has two: hero and closing). Steps: e-mail →
 * optional age + interests → success. Nothing is sent to the server before the
 * second step is saved or skipped.
 */
export default function WaitlistCard({ placement, showCount = false }: { placement: Placement; showCount?: boolean }) {
  const t = useTranslations("evHome");
  const w = useWaitlist();
  const { state } = w;
  const mine = state.active === placement;
  const showStep2 = state.phase === "step2" && mine;
  const showOk = state.phase === "ok";
  const lit = showOk || showStep2;
  const closing = placement === "closing";
  const okRef = useRef<HTMLDivElement>(null);
  const wasOk = useRef(false);

  // success → the card the visitor filled in takes focus (the other one just updates)
  useEffect(() => {
    if (showOk && !wasOk.current && mine) okRef.current?.focus({ preventScroll: true });
    wasOk.current = showOk;
  }, [showOk, mine]);

  let body: ReactNode;
  if (showOk) body = <OkStep ref={okRef} />;
  else if (showStep2) body = <Step2 />;
  else body = <FormStep placement={placement} showCount={showCount} />;

  return (
    <div
      className={`hm-wl${lit ? " hm-lit" : ""}`}
      id={closing ? "zoznam-2" : "zoznam"}
      data-r={closing ? "1" : "2"}
    >
      {body}
    </div>
  );
}

/* ------------------------------------------------------------------ step 1 */

function FormStep({ placement, showCount }: { placement: Placement; showCount: boolean }) {
  const t = useTranslations("evHome");
  const locale = useLocale();
  const w = useWaitlist();
  const closing = placement === "closing";
  // the server turned the address down at the last step → this card is back with the address and a message
  const bounced = w.state.bounced?.placement === placement;
  const [value, setValue] = useState(() => (bounced ? w.state.email : ""));
  const [hp, setHp] = useState("");
  const [err, setErr] = useState<FormError>(() => (bounced ? { kind: "invalid" } : null));
  const [typoSeen, setTypoSeen] = useState<string | null>(null);
  const [errSeq, setErrSeq] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const idp = closing ? "em2" : "em1";
  useEffect(() => {
    if (bounced) inputRef.current?.focus({ preventScroll: true });
    // only when the card mounts after a bounce
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // a new object + a new key every time, so the same message is announced again on a repeated submit
  function fail(e: NonNullable<FormError>) {
    setErr(e);
    setErrSeq((n) => n + 1);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const email = normalizeEmail(value);
    if (!email) {
      fail({ kind: "empty" });
      inputRef.current?.focus();
      return;
    }
    if (!isValidEmail(email)) {
      fail({ kind: "invalid" });
      inputRef.current?.focus();
      return;
    }
    const fix = suggestEmail(email);
    if (fix && typoSeen !== email) {
      setTypoSeen(email);
      fail({ kind: "typo", suggestion: fix });
      return;
    }
    setErr(null);
    w.begin(email, placement, hp);
  }

  function acceptTypo(fixed: string) {
    setValue(fixed);
    setErr(null);
    w.begin(fixed, placement, hp);
  }

  const errText =
    err === null
      ? null
      : err.kind === "typo"
        ? typoLine(t("wl.err.typo", { suggestion: err.suggestion }), () => acceptTypo(err.suggestion))
        : t(`wl.err.${err.kind}`);

  const consent = (
    <>
      {withMail(t("wl.consent"))}{" "}
      <Link href={PRIVACY_HREF} prefetch={false}>
        {t("wl.consentLink")}
      </Link>
    </>
  );
  const counted = showCount && w.count !== null;

  return (
    <div className="hm-wl-step" data-step="1">
      {closing ? (
        <>
          <GhostTicket />
          <h3 style={{ marginTop: 20 }}>{t("close.cardTitle")}</h3>
        </>
      ) : (
        <>
          <div className="hm-wl-top">
            <span className="hm-wl-badge">
              <i aria-hidden="true" />
              {t("wl.badge")}
            </span>
            <span className="hm-wl-plat">{t("wl.platforms")}</span>
          </div>
          <h2>{t("wl.title")}</h2>
        </>
      )}
      <form noValidate method="post" action="/#zoznam" onSubmit={submit}>
        <label className="hm-sr" htmlFor={idp}>
          {t("wl.emailLabel")}
        </label>
        <div className={`hm-row${err ? " hm-bad" : ""}`}>
          <input
            ref={inputRef}
            id={idp}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={t("wl.placeholder")}
            required
            value={value}
            aria-describedby={`${idp}-e ${idp}-c`}
            aria-invalid={err && err.kind !== "typo" ? true : undefined}
            onChange={(e) => {
              setValue(e.target.value);
              if (err) setErr(null);
            }}
          />
          <button className="hm-btn" type="submit">
            <span className="hm-lbl">{t("wl.submit")}</span>
            <svg className="hm-arr" width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        {/* honeypot: invisible to people, tempting to bots */}
        <div className="hm-hp" aria-hidden="true">
          <label>
            {t("wl.honeypot")}
            <input
              type="text"
              name="hm_note"
              tabIndex={-1}
              autoComplete="off"
              data-1p-ignore
              data-lpignore="true"
              data-form-type="other"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
            />
          </label>
        </div>
        <p className="hm-err" id={`${idp}-e`} role="alert">
          {errText ? (
            <span key={errSeq} className="hm-err-in">
              <ErrIcon />
              <span>{errText}</span>
            </span>
          ) : null}
        </p>
      </form>
      <p className="hm-consent" id={`${idp}-c`}>
        {consent}
      </p>
      {counted ? (
        <p className="hm-wl-count" data-wl-count>
          <i aria-hidden="true" />
          <span>{t("wl.count", { n: (w.count as number).toLocaleString(locale) })}</span>
        </p>
      ) : null}
      {!closing ? (
        <ul className="hm-perks-mini" aria-label={t("wl.perksLabel")}>
          <li>
            <span className="hm-pi">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#8A5A0B" strokeWidth="1.5" strokeLinecap="round">
                <path d="M5.5 9.3a2.5 2.5 0 1 1 5 0c0 .9-.4 1.3-.8 1.8H6.3c-.4-.5-.8-.9-.8-1.8Z" fill="#F4C25A" />
                <path d="M6.8 13.5h2.4M8 2v1.6M3.4 4l1.1 1.1M12.6 4l-1.1 1.1" />
              </svg>
            </span>
            {t("wl.perk1")}
          </li>
          <li>
            <span className="hm-pi">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#23407A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.5 3.5h11v7h-6l-3.5 2.6v-2.6H2.5Z" />
                <path d="M5.5 7h5" stroke="#E9A93A" />
              </svg>
            </span>
            {t("wl.perk2")}
          </li>
          <li>
            <span className="hm-pi">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#23407A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="3.5" width="12" height="9" rx="2" />
                <path d="m2.5 4.5 5.5 4 5.5-4" />
              </svg>
            </span>
            {t("wl.perk3")}
          </li>
        </ul>
      ) : null}
    </div>
  );
}

function GhostTicket() {
  const t = useTranslations("evHome");
  const days = t("common.weekdays").split(",");
  return (
    <div className="hm-ticket hm-ghosted" aria-hidden="true" style={{ marginTop: 0 }}>
      <span className="hm-glow" />
      <div className="hm-tk-main">
        <p className="hm-tk-k">{t("wl.ok.ticketKicker")}</p>
        <p className="hm-tk-t">{t("wl.ok.ticketTitle")}</p>
        <div className="hm-tk-meta">
          <span>{t("close.ticketEmail")}</span>
          <span>{t("common.profileUnknown")}</span>
        </div>
        <div className="hm-tk-week">
          {days.map((d) => (
            <div key={d}>
              <i />
              {d}
            </div>
          ))}
        </div>
      </div>
      <div className="hm-tk-stub">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ICON} alt="" />
        <span>19:30</span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ step 2 */

function Step2() {
  const t = useTranslations("evHome");
  const w = useWaitlist();
  const { state } = w;
  const [age, setAge] = useState<number | null>(null);
  const [ints, setInts] = useState<string[]>([]);
  const headRef = useRef<HTMLHeadingElement>(null);
  const uid = useId();
  const ages = w.ageOptions;

  // the step's heading takes focus, so a screen reader hears that sign-up is not finished yet
  useEffect(() => {
    headRef.current?.focus({ preventScroll: true });
  }, []);

  const names = useIntNames();

  return (
    <div className="hm-wl-step" data-step="2">
      <p className="hm-thanks-mini">{t("wl.s2.thanks")}</p>
      <h3 tabIndex={-1} ref={headRef}>
        {t("wl.s2.title")}
      </h3>
      <div className="hm-opt-lbl">
        <span id={`age-${uid}`} style={{ fontWeight: 500, color: "var(--ink)", fontSize: "13.5px" }}>
          {t("wl.s2.ageLabel")}
        </span>
        <span>{t("wl.s2.optional")}</span>
      </div>
      <div className="hm-chips" role="group" aria-labelledby={`age-${uid}`} data-age>
        {ages.map((a) => (
          <button
            key={a}
            type="button"
            className="hm-chip hm-age"
            aria-pressed={age === a}
            onClick={() => setAge(age === a ? null : a)}
          >
            {a}
          </button>
        ))}
      </div>
      <div className="hm-opt-lbl">
        <span id={`int-${uid}`} style={{ fontWeight: 500, color: "var(--ink)", fontSize: "13.5px" }}>
          {t("wl.s2.intLabel")}
        </span>
        <span>{t("wl.s2.optionalMulti")}</span>
      </div>
      <div className="hm-chips" role="group" aria-labelledby={`int-${uid}`} data-int>
        {INTEREST_KEYS.map((k) => (
          <button
            key={k}
            type="button"
            className="hm-chip"
            aria-pressed={ints.includes(k)}
            onClick={() => setInts(ints.includes(k) ? ints.filter((x) => x !== k) : [...ints, k])}
          >
            <i style={{ background: COLOR[k] }} />
            {names[k]}
          </button>
        ))}
      </div>
      {state.saveError ? (
        <p className="hm-err" role="alert">
          <ErrIcon />
          <span>{t(`wl.err.${state.saveError}`)}</span>
        </p>
      ) : null}
      <div className="hm-step2-actions">
        <button
          className="hm-btn"
          type="button"
          aria-busy={state.busy || undefined}
          disabled={state.busy}
          onClick={() => w.save({ age, interests: ints })}
        >
          <span className="hm-spin" aria-hidden="true" />
          <span className="hm-lbl">{state.busy ? t("wl.s2.saving") : t("wl.s2.save")}</span>
        </button>
        <button className="hm-linkbtn" type="button" disabled={state.busy} onClick={() => w.save({ age: null, interests: [] })}>
          {t("wl.s2.skip")}
        </button>
      </div>
    </div>
  );
}

function useIntNames(): Record<string, string> {
  const t = useTranslations("evHome");
  return {
    stories: t("talks.stories"),
    logic: t("talks.logic"),
    feelings: t("talks.feelings"),
    sounds: t("talks.sounds"),
    thinking: t("talks.thinking"),
    slp: t("wl.int.slp"),
  };
}

/* ----------------------------------------------------------------- success */


function OkStep({ ref }: { ref: Ref<HTMLDivElement> }) {
  const t = useTranslations("evHome");
  const w = useWaitlist();
  const { state } = w;
  const names = useIntNames();
  const days = t("common.weekdays").split(",");
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hid = useId();
  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);
  // this step only ever renders in the browser after a click, so reading navigator here cannot mismatch
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const tags = [mask(state.email)];
  if (state.age) tags.push(t("common.profileAge", { age: state.age }));
  state.interests.slice(0, 2).forEach((k) => tags.push(names[k]));
  if (state.interests.length > 2) tags.push(`+${state.interests.length - 2}`);

  const n = state.age ? countForAge(w.ageRanges, state.age) : w.total;
  const line = state.age
    ? md(t("wl.ok.lineAge", { age: state.age, n }))
    : md(t("wl.ok.lineNone", { n: w.total, areas: w.areaCount }));

  const url = shareUrl(state.code ?? "");
  const shown = url.replace("https://www.", "");
  const text = t("wl.ok.shareText");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // clipboard blocked (in-app browser, insecure context): select the link so it can be copied by hand
      const el = codeRef.current;
      if (el) window.getSelection()?.selectAllChildren(el);
      return;
    }
    setCopied(true);
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="hm-wl-step hm-ok" data-step="3" role="group" aria-labelledby={hid} tabIndex={-1} ref={ref}>
      <div className="hm-ok-head">
        <span className="hm-bulbmark" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="#8A5A0B" strokeWidth="1.6" strokeLinecap="round">
            <path d="M7.2 13a3.8 3.8 0 1 1 7.6 0c0 1.2-.6 1.9-1.2 2.7H8.4c-.6-.8-1.2-1.5-1.2-2.7Z" fill="#F4C25A" />
            <path d="M9 19h4M11 2.5v2M4.6 5.1 6 6.5M17.4 5.1 16 6.5" />
          </svg>
        </span>
        <div>
          <p className="hm-ok-k">{t("wl.ok.kicker")}</p>
          <h3 id={hid}>{t("wl.ok.title")}</h3>
        </div>
      </div>
      <div className="hm-ticket">
        <span className="hm-glow" />
        <div className="hm-tk-main">
          <p className="hm-tk-k">
            <b>●</b> {t("wl.ok.ticketKicker")}
          </p>
          <p className="hm-tk-t">{t("wl.ok.ticketTitle")}</p>
          <div className="hm-tk-meta">
            {tags.map((x, i) => (
              <span key={i}>{x}</span>
            ))}
          </div>
          <p className="hm-tk-line">{line}</p>
          <div className="hm-tk-week" role="img" aria-label={t("wl.ok.weekLabel")}>
            {days.map((d, i) => (
              <div key={d}>
                <i style={{ ["--k" as string]: i }} />
                {d}
              </div>
            ))}
          </div>
        </div>
        <div className="hm-tk-stub">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ICON} alt="" />
          <span>19:30</span>
        </div>
      </div>
      <ol className="hm-next">
        {[1, 2, 3].map((i) => (
          <li key={i}>
            <span className="hm-n">{i}</span>
            <div>
              <b>{t(`wl.ok.n${i}t`)}</b>
              {t(`wl.ok.n${i}b`)}
            </div>
          </li>
        ))}
      </ol>
      <div className="hm-share">
        <p>
          {t("wl.ok.shareTitle")}
          <small>{t("wl.ok.shareSub")}</small>
        </p>
        <div className="hm-reflink">
          <code data-ref ref={codeRef}>{shown}</code>
          <button className={`hm-ghost${copied ? " hm-done" : ""}`} type="button" onClick={copy}>
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" />
              <path d="M10.5 3.2V3A1.5 1.5 0 0 0 9 1.5H3A1.5 1.5 0 0 0 1.5 3v6A1.5 1.5 0 0 0 3 10.5h.2" />
            </svg>
            <span aria-live="polite">{copied ? t("wl.ok.copied") : t("wl.ok.copy")}</span>
          </button>
        </div>
        <div className="hm-acts">
          <a className="hm-ghost" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`}>
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.5 13.5l.8-2.8A5.8 5.8 0 1 1 5.4 12.8Z" />
            </svg>
            {t("wl.ok.whatsapp")}
          </a>
          <a
            className="hm-ghost"
            href={`mailto:?subject=${encodeURIComponent(t("wl.ok.mailSubject"))}&body=${encodeURIComponent(`${text}\n${url}`)}`}
          >
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
              <rect x="2" y="3.5" width="12" height="9" rx="2" />
              <path d="m2.5 4.5 5.5 4 5.5-4" />
            </svg>
            {t("wl.ok.email")}
          </a>
          {canShare ? (
            <button
              className="hm-ghost"
              type="button"
              onClick={() => navigator.share({ title: "Evolvea", text, url }).catch(() => {})}
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 10V2M5 4.5 8 1.5l3 3" />
                <path d="M4 7H3v7h10V7h-1" />
              </svg>
              {t("wl.ok.share")}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
