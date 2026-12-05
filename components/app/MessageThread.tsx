"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Icon } from "@/components/ds";
import { StateArt } from "@/components/v2/Art";
import { V2Icon } from "@/components/v2/V2Icon";
import { markThreadReadAction, sendMessageAction } from "@/lib/parent/actions";
import type { Json } from "@/lib/database.types";
import type { MessageRow } from "@/lib/data/messages";
import "@/styles/ds/screens/review.css";

const isObj = (v: Json | null | undefined): v is { [k: string]: Json | undefined } =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Consecutive bubbles of one sender closer than this share one time line. */
const GROUP_MS = 10 * 60_000;

/**
 * Two-party thread (parent ↔ therapist) around one child — DESIGN-WEB §2.9,
 * shared by the therapist's family detail and the parent's messages (Profil → Správy).
 *
 * - bubbles: the parent's v2 look (SPEC §4) is a raised white incoming bubble and an accent-tint outgoing one
 *   (styles/ds/screens/messages.css, under `.ev-v2`); the therapist portal keeps `--surface` + `--fill`;
 * - system events are centred `foot` lines with an icon (no emoji); for the parent a "plan assigned" event is a
 *   rich card (kicker, plan title, "Zobraziť plán");
 * - `role="log"` + `aria-live="polite"`, composer with a visible label for screen readers;
 * - marks incoming messages read on mount, refreshes every 30 s while visible.
 *
 * Optional props (all backwards compatible):
 * - `layout`: "inline" (default; a card in a column, the log scrolls inside max-height 420)
 *   or "page" (Správy: the log flows with the page and the composer sticks above the tab bar);
 * - `now`: ISO instant from the server, enables "Dnes / Včera" in the time lines;
 * - `otherName`: name shown in the time line of incoming messages;
 * - `planHref`: shows a "Zobraziť" link in "plan assigned" events (parent: "/app/plan");
 * - `viewer`: "parent" (default) or "therapist" — only changes the empty-state text;
 * - `dry`: a non-production preview; sending only clears the composer, nothing is marked read or refreshed, so the
 *   preview never writes to the database.
 */
export default function MessageThread({
  childId,
  myId,
  messages,
  hasUnread,
  layout = "inline",
  now,
  otherName,
  planHref,
  viewer = "parent",
  dry = false,
}: {
  childId: string;
  myId: string;
  messages: MessageRow[];
  hasUnread: boolean;
  layout?: "inline" | "page";
  now?: string;
  otherName?: string;
  planHref?: string;
  viewer?: "parent" | "therapist";
  dry?: boolean;
}) {
  const t = useTranslations("evTherapist.thread");
  const format = useFormatter();
  const router = useRouter();
  const [body, setBody] = useState("");
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const listRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (hasUnread && !dry) void markThreadReadAction(childId);
  }, [childId, hasUnread, dry]);

  // New messages scroll into view without animation. Only the log container
  // scrolls (inline); scrollIntoView would move the whole page, so the page
  // layout does it only when the newest message is what the parent came for.
  useEffect(() => {
    if (layout === "inline") {
      const el = listRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    } else if (messages.length > 0) {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });
    }
  }, [messages.length, layout]);

  // The reply of the other side arrives without any action of the reader
  // (promised within 24 h): a light poll, only while the tab is visible.
  useEffect(() => {
    if (dry) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 30000);
    return () => window.clearInterval(id);
  }, [router, dry]);

  const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Europe/Bratislava" });
  const today = now ? dayKey(now) : null;
  const yesterday = now ? dayKey(new Date(new Date(now).getTime() - 86_400_000).toISOString()) : null;

  const stamp = (iso: string) => {
    const time = format.dateTime(new Date(iso), { hour: "2-digit", minute: "2-digit" });
    const key = dayKey(iso);
    if (today && key === today) return t("todayAt", { time });
    if (yesterday && key === yesterday) return t("yesterdayAt", { time });
    return t("dateAt", { date: format.dateTime(new Date(iso), { day: "numeric", month: "numeric" }), time });
  };

  const systemLine = (m: MessageRow) => {
    const event = isObj(m.meta) ? m.meta.event : undefined;
    if (event === "plan_assigned") {
      const title = isObj(m.meta) && typeof m.meta.plan_title === "string" ? m.meta.plan_title : "";
      return { icon: "calendar" as const, text: t("planAssigned", { title }), link: planHref, plan: title };
    }
    if (event === "welcome") {
      // parent: "Rodina je prepojená s logopédom · 18. 11." (mockup d)
      const date = format.dateTime(new Date(m.created_at), { day: "numeric", month: "numeric" });
      return { icon: "users" as const, text: viewer === "parent" ? `${t("welcome")} · ${date}` : t("welcome"), link: undefined, plan: null };
    }
    return { icon: "info" as const, text: t("systemGeneric"), link: undefined, plan: null };
  };

  function send() {
    const text = body.trim();
    if (!text || pending) return;
    setFailed(false);
    if (dry) {
      setBody("");
      if (fieldRef.current) fieldRef.current.style.height = "";
      return;
    }
    startTransition(async () => {
      const fd = new FormData();
      fd.set("child_id", childId);
      fd.set("body", text);
      try {
        const res = await sendMessageAction(null, fd);
        if (res?.error) {
          setFailed(true);
        } else {
          setBody("");
          if (fieldRef.current) fieldRef.current.style.height = "";
        }
      } catch {
        setFailed(true);
      }
    });
  }

  // Enter sends on desktop, Shift+Enter adds a line; on phones (coarse pointer) Enter adds a line.
  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    e.preventDefault();
    send();
  }

  const empty = body.trim() === "";

  // index of the last bubble of each group (carries the time line)
  const rendered = messages.map((m, i) => {
    if (m.kind === "system") return { m, last: false, system: true };
    const next = messages[i + 1];
    const last =
      !next ||
      next.kind === "system" ||
      next.sender_id !== m.sender_id ||
      new Date(next.created_at).getTime() - new Date(m.created_at).getTime() > GROUP_MS;
    return { m, last, system: false };
  });

  return (
    <div className={`thread thread--${layout}`}>
      {messages.length === 0 ? (
        <div className="thread__empty">
          {viewer === "parent" ? <StateArt name="messages-empty" className="thread__empty-art" /> : <Icon name="chat" size={24} className="thread__empty-icon" />}
          <p className="thread__empty-title t-headline">{t("emptyTitle")}</p>
          <p className="thread__empty-body t-body t-soft">{t(viewer === "therapist" ? "emptyLeadTherapist" : "emptyLead")}</p>
        </div>
      ) : (
        <div className="thread__log" role="log" aria-live="polite" aria-label={t("logLabel")} ref={listRef}>
          {rendered.map(({ m, last, system }) => {
            if (system) {
              const line = systemLine(m);
              if (viewer === "parent" && line.plan !== null) {
                return (
                  <div key={m.id} className="thread__event">
                    <span className="thread__event-ic" aria-hidden="true">
                      <V2Icon name="plan" />
                    </span>
                    <div className="thread__event-txt">
                      <p className="v2-kicker v2-kicker--plain">{t("planKicker")}</p>
                      <p className="thread__event-title">{line.plan || t("planKicker")}</p>
                      <p className="v2-cap">{stamp(m.created_at)}</p>
                    </div>
                    {line.link && (
                      <Link href={line.link} className="thread__event-link">
                        {t("planOpen")}
                        <V2Icon name="chevR" size="s" />
                      </Link>
                    )}
                  </div>
                );
              }
              return (
                <div key={m.id} className="thread__system">
                  <Icon name={line.icon} size={16} />
                  <span>{line.text}</span>
                  {line.link && (
                    <Link href={line.link} className="thread__system-link">
                      {t("show")}
                    </Link>
                  )}
                </div>
              );
            }
            const mine = m.sender_id === myId;
            return (
              <div key={m.id} className={`thread__item thread__item--${mine ? "mine" : "theirs"}${last ? " thread__item--last" : ""}`}>
                <div className="thread__bubble">{m.body}</div>
                {last && (
                  <p className="thread__time">
                    {mine
                      ? `${stamp(m.created_at)}${m.read_at ? ` · ${t("read")}` : ""}`
                      : `${viewer === "therapist" && otherName ? `${otherName} · ` : ""}${stamp(m.created_at)}`}
                  </p>
                )}
              </div>
            );
          })}
          <div ref={endRef} aria-hidden="true" />
        </div>
      )}

      <div className="thread__composer">
        {failed && (
          <p className="thread__error" role="alert">
            <Icon name="info" size={16} />
            {t("sendError")}
          </p>
        )}
        <form
          className="thread__form"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <label className="visually-hidden" htmlFor={`msg-${childId}`}>
            {t("composerLabel")}
          </label>
          <textarea
            ref={fieldRef}
            id={`msg-${childId}`}
            className="thread__field"
            name="body"
            rows={1}
            maxLength={4000}
            placeholder={t("composerPlaceholder")}
            value={body}
            aria-invalid={failed || undefined}
            onKeyDown={onKeyDown}
            onChange={(e) => {
              setBody(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${e.target.scrollHeight}px`;
            }}
          />
          <button
            type="submit"
            className="thread__send"
            aria-label={pending ? t("sending") : t("send")}
            aria-disabled={empty || pending || undefined}
            aria-busy={pending || undefined}
            data-empty={empty || undefined}
            onClick={(e) => {
              if (empty || pending) e.preventDefault();
            }}
          >
            <Icon name="send" size={24} />
          </button>
        </form>
      </div>
    </div>
  );
}
