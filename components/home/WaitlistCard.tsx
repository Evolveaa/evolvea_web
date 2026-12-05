"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { shareUrl } from "@/lib/home/data";
import { isValidEmail, normalizeEmail, suggestEmail } from "@/lib/waitlist/core";
import ListSphere from "./ListSphere";
import { useWaitlist, type Placement } from "./WaitlistProvider";

const PRIVACY_HREF = "/sukromie";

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
 * One waiting-list card (the page has two: hero and closing). An evening-blue
 * card with a small globe in its corner: one place on it is an empty amber ring
 * while the form waits and fills with light when the visitor joins (a short
 * spark runs to it from the button). One step: the e-mail is saved straight
 * away, then both cards show the confirmation; only the card that was used
 * offers the invite link.
 */
export default function WaitlistCard({ placement, showCount = false }: { placement: Placement; showCount?: boolean }) {
  const t = useTranslations("evHome");
  const w = useWaitlist();
  const { state } = w;
  const mine = state.active === placement;
  const showOk = state.phase === "ok";
  const busy = state.busy && mine;
  const closing = placement === "closing";
  const cardRef = useRef<HTMLDivElement>(null);
  const sparkRef = useRef<HTMLSpanElement>(null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const wasOk = useRef(false);
  const hid = useId();

  // where the spark starts: the centre of the button the visitor just pressed
  useEffect(() => {
    const card = cardRef.current;
    const btn = card?.querySelector<HTMLElement>(".hm-btn");
    if (!busy || !card || !btn) return;
    const c = card.getBoundingClientRect();
    const b = btn.getBoundingClientRect();
    from.current = { x: b.left + b.width / 2 - c.left, y: b.top + b.height / 2 - c.top };
  }, [busy]);

  // success → the card the visitor filled in takes focus (the other one just updates),
  // and a short spark runs from the button to the empty place on the globe
  useEffect(() => {
    const first = showOk && !wasOk.current;
    wasOk.current = showOk;
    if (!first || !mine) return;
    const card = cardRef.current;
    card?.focus({ preventScroll: true });
    const spark = sparkRef.current;
    const slot = card?.querySelector(".hm-lsph-slot");
    const a = from.current;
    const still =
      matchMedia("(prefers-reduced-motion: reduce)").matches || !!card?.closest(".hm-static") || typeof spark?.animate !== "function";
    if (!card || !spark || !slot || !a || still) return;
    const c = card.getBoundingClientRect();
    const s = slot.getBoundingClientRect();
    const b = { x: s.left + s.width / 2 - c.left, y: s.top + s.height / 2 - c.top };
    // a gentle arc: the midpoint lifts a little to the left of the straight line
    const m = { x: (a.x + b.x) / 2 - Math.abs(b.y - a.y) * 0.12, y: (a.y + b.y) / 2 - 18 };
    const at = (p: { x: number; y: number }, k: number) => `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(${k})`;
    spark.animate(
      [
        { transform: at(a, 0.5), opacity: 0 },
        { transform: at(a, 1), opacity: 1, offset: 0.12 },
        { transform: at(m, 1.1), opacity: 1, offset: 0.55 },
        { transform: at(b, 0.7), opacity: 0.9, offset: 0.92 },
        { transform: at(b, 0.4), opacity: 0 },
      ],
      { duration: 620, easing: "cubic-bezier(.45,0,.2,1)" },
    );
  }, [showOk, mine]);

  return (
    <div
      ref={cardRef}
      className={`hm-wl${showOk ? " hm-lit" : ""}`}
      id={closing ? "zoznam-2" : "zoznam"}
      data-r={closing ? "1" : "2"}
      data-fly={showOk && mine ? "" : undefined}
      role={showOk ? "group" : undefined}
      aria-labelledby={showOk ? hid : undefined}
      tabIndex={showOk ? -1 : undefined}
    >
      <div className="hm-wl-head">
        {showOk ? (
          <h3 className="hm-wl-title hm-wl-step" id={hid}>
            {t("wl.ok.title")}
          </h3>
        ) : (
          <p className="hm-wl-title">{t("wl.badge")}</p>
        )}
        <ListSphere lit={showOk} />
      </div>
      {showOk ? <OkStep invite={mine} /> : <FormStep placement={placement} showCount={showCount} />}
      <span className="hm-wl-spark" ref={sparkRef} aria-hidden="true" />
    </div>
  );
}

/* ------------------------------------------------------------------ the form */

function FormStep({ placement, showCount }: { placement: Placement; showCount: boolean }) {
  const t = useTranslations("evHome");
  const locale = useLocale();
  const w = useWaitlist();
  const closing = placement === "closing";
  const [value, setValue] = useState("");
  const [hp, setHp] = useState("");
  const [err, setErr] = useState<FormError>(null);
  const [typoSeen, setTypoSeen] = useState<string | null>(null);
  const [errSeq, setErrSeq] = useState(0);
  const busy = w.state.busy && w.state.active === placement;
  // the server's answer for this card (the database can refuse an address the browser accepted)
  const saveErr = w.state.active === placement ? w.state.saveError : null;
  const errorSeq = w.state.errorSeq;
  const inputRef = useRef<HTMLInputElement>(null);
  const idp = closing ? "em2" : "em1";
  // the server refused the address → back to the field so it can be corrected
  useEffect(() => {
    if (saveErr === "invalid") inputRef.current?.focus({ preventScroll: true });
  }, [saveErr, errorSeq]);

  // a new object + a new key every time, so the same message is announced again on a repeated submit
  function fail(e: NonNullable<FormError>) {
    setErr(e);
    setErrSeq((n) => n + 1);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return; // the button stays focusable while sending (a disabled button drops focus to <body>)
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
    void w.begin(email, placement, hp);
  }

  function acceptTypo(fixed: string) {
    setValue(fixed);
    setErr(null);
    void w.begin(fixed, placement, hp);
  }

  const errText =
    err === null
      ? saveErr
        ? t(`wl.err.${saveErr}`)
        : null
      : err.kind === "typo"
        ? typoLine(t("wl.err.typo", { suggestion: err.suggestion }), () => acceptTypo(err.suggestion))
        : t(`wl.err.${err.kind}`);

  const counted = showCount && w.count !== null;

  return (
    <div className="hm-wl-step" data-step="1">
      <form noValidate method="post" action="/#zoznam" onSubmit={submit}>
        <label className="hm-sr" htmlFor={idp}>
          {t("wl.emailLabel")}
        </label>
        <div className={`hm-row${err || saveErr === "invalid" ? " hm-bad" : ""}`}>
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
            aria-invalid={(err && err.kind !== "typo") || saveErr === "invalid" ? true : undefined}
            readOnly={busy}
            onChange={(e) => {
              setValue(e.target.value);
              if (err) setErr(null);
            }}
          />
          <button className="hm-btn" type="submit" aria-busy={busy || undefined}>
            <span className="hm-spin" aria-hidden="true" />
            {/* both labels share one grid cell, so the button keeps its width while sending */}
            <span className="hm-lbl">
              <span className="hm-lbl-go">{t("wl.submit")}</span>
              <span className="hm-lbl-busy">{t("wl.submitting")}</span>
            </span>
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
            <span key={err ? `c${errSeq}` : `s${errorSeq}`} className="hm-err-in">
              <ErrIcon />
              <span>{errText}</span>
            </span>
          ) : null}
        </p>
      </form>
      <p className="hm-consent hm-wl-foot">
        <span className="hm-once" id={`${idp}-c`}>
          {t("wl.once")}
        </span>
        <span className="hm-sep" aria-hidden="true">
          ·
        </span>
        <Link href={PRIVACY_HREF} prefetch={false}>
          {t("wl.consentLink")}
        </Link>
      </p>
      {counted ? (
        <p className="hm-wl-count" data-wl-count>
          <span>{t("wl.count", { n: (w.count as number).toLocaleString(locale) })}</span>
        </p>
      ) : null}
    </div>
  );
}

/* ----------------------------------------------------------------- success */

/** The confirmation under the lit globe: the one promise, the address, and (in the card that was used) the invite link. */
function OkStep({ invite }: { invite: boolean }) {
  const t = useTranslations("evHome");
  const w = useWaitlist();
  const { state } = w;
  const [copied, setCopied] = useState(false);
  const codeRef = useRef<HTMLElement>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);
  // this step only ever renders in the browser after a click, so reading navigator here cannot mismatch
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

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
    <div className="hm-wl-step hm-ok" data-step="3">
      <p className="hm-ok-once">
        <span>{t("wl.ok.once")}</span>
        <span className="hm-ok-mail">{mask(state.email)}</span>
      </p>
      {invite ? (
        <div className="hm-share">
          <p>{t("wl.ok.shareTitle")}</p>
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
            ) : (
              <>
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
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
