"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useLayoutEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Disclosure, Group, IconButton, reducedMotion, useIsClient, useModal, usePresence } from "@/components/ds";
import type { ConversationPicture } from "@/lib/conversation/types";
import { getPortalRoot } from "@/lib/ui/portal";
import { RichText } from "./RichText";

/** The illustrations are 800 × 600 SVGs with their own light ground (kept in dark mode, DESIGN §6.22). */
function Picture({ src, alt = "", eager }: { src: string; alt?: string; eager?: boolean }) {
  return (
    <Image
      src={src}
      alt={alt}
      width={800}
      height={600}
      unoptimized
      draggable={false}
      loading={eager ? "eager" : "lazy"}
    />
  );
}

/**
 * DESIGN.md §6.22: horizontal scroll-snap panels (touch swipe is native), pager with round
 * arrows + "Obrázok 1 z 5" + dots, keyboard ←/→ on the focused carousel, tap a panel → full-bleed
 * viewer (owned by the player). Below: the collapsible "Opis obrázka" for the current panel
 * (parent only).
 */
export function PictureCarousel({
  pictures,
  descriptions,
  general,
  index,
  onIndex,
  onOpen,
  lang,
}: {
  pictures: ConversationPicture[];
  descriptions: string[];
  general: string;
  index: number;
  onIndex: (i: number) => void;
  /** tap on a panel: open the full-bleed viewer at that picture */
  onOpen: (i: number) => void;
  /** content language when it differs from the UI language */
  lang?: string;
}) {
  const t = useTranslations("ev");
  const scroller = useRef<HTMLDivElement>(null);
  /** true while the panels move (swipe or our own smooth scroll): the scroll position is the truth then */
  const moving = useRef(false);
  const settle = useRef(0);
  const n = pictures.length;
  const many = n > 1;

  const panelAt = useCallback(() => {
    const el = scroller.current;
    if (!el || el.clientWidth === 0) return -1;
    const first = el.children[0] as HTMLElement | undefined;
    const second = el.children[1] as HTMLElement | undefined;
    const stride = first && second ? second.offsetLeft - first.offsetLeft : el.clientWidth;
    return Math.max(0, Math.min(n - 1, Math.round(el.scrollLeft / stride)));
  }, [n]);

  const scrollToPanel = useCallback((i: number, smooth: boolean) => {
    const el = scroller.current;
    if (!el) return;
    const panel = el.children[i] as HTMLElement | undefined;
    el.scrollTo({
      left: panel ? panel.offsetLeft - el.offsetLeft : 0,
      behavior: smooth && !reducedMotion() ? "smooth" : "auto",
    });
  }, []);

  const markMoving = () => {
    moving.current = true;
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      moving.current = false;
    }, 160);
  };
  useEffect(() => () => window.clearTimeout(settle.current), []);

  const go = (i: number, smooth = true) => {
    const next = Math.max(0, Math.min(n - 1, i));
    if (smooth) markMoving();
    scrollToPanel(next, smooth);
    onIndex(next);
  };

  /* follow an index set from outside (resume / going back / paging in the full-bleed viewer) */
  useLayoutEffect(() => {
    if (moving.current) return;
    const at = panelAt();
    if (at >= 0 && at !== index) scrollToPanel(index, false);
  }, [index, panelAt, scrollToPanel]);

  /* the swipe position decides the current panel */
  const onScroll = () => {
    markMoving();
    const i = panelAt();
    if (i >= 0 && i !== index) onIndex(i);
  };

  const keyGo = (i: number) => {
    const next = Math.max(0, Math.min(n - 1, i));
    go(next);
    /* roving tabindex: keyboard focus follows the visible panel, so Enter opens the one shown */
    (scroller.current?.children[next] as HTMLElement | undefined)?.focus({ preventScroll: true });
  };
  const onKey = (e: ReactKeyboardEvent) => {
    if (!many) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      e.stopPropagation();
      keyGo(index + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      e.stopPropagation();
      keyGo(index - 1);
    }
  };

  return (
    <div className="cvp-pics">
      <div
        ref={scroller}
        className={many ? "cvp-pics__scroller" : "cvp-pics__scroller cvp-pics__scroller--single"}
        onScroll={onScroll}
        onKeyDown={onKey}
        role="group"
        aria-roledescription="carousel"
        aria-label={t("player.pictures")}
      >
        {pictures.map((p, i) => (
          <button
            key={p.src}
            type="button"
            className="cvp-pics__panel"
            onClick={() => {
              onIndex(i);
              onOpen(i);
            }}
            aria-label={many ? `${t("player.pictureOf", { n: i + 1, total: n })}: ${p.alt}` : p.alt}
            aria-current={many && i === index ? "true" : undefined}
            tabIndex={i === index ? 0 : -1}
            lang={lang}
          >
            <Picture src={p.src} eager={i === index} />
          </button>
        ))}
      </div>

      {many && (
        <div className="cvp-pager">
          <IconButton
            icon="chevron-left"
            look="round"
            label={t("player.picturePrev")}
            disabled={index === 0}
            onClick={() => go(index - 1)}
          />
          <div className="cvp-pager__mid">
            <p className="t-foot t-soft ds-num" aria-live="polite">
              {t("player.pictureOf", { n: index + 1, total: n })}
            </p>
            <span className="cvp-pager__dots" aria-hidden="true">
              {pictures.map((p, i) => (
                <i key={p.src} className={i === index ? "is-on" : undefined} />
              ))}
            </span>
          </div>
          <IconButton
            icon="chevron-right"
            look="round"
            label={t("player.pictureNext")}
            disabled={index === n - 1}
            onClick={() => go(index + 1)}
          />
        </div>
      )}

      <Group className="cvp-pics__desc">
        <Disclosure title={t("player.pictureDescription")} level={2}>
          <div lang={lang}>
            <RichText text={descriptions[index] ?? descriptions[0] ?? ""} />
            {general && <RichText text={general} />}
          </div>
        </Disclosure>
      </Group>
    </div>
  );
}

/**
 * The stimulus during the questions (picture exercises): a strip of 4:3 thumbnails with the one the
 * question is about outlined and "Obrázok 2 z 5" above it; a single picture is shown inline instead.
 * Tapping a picture opens the full-bleed viewer at it.
 */
export function QuestionPictures({
  pictures,
  current,
  onOpen,
  lang,
}: {
  pictures: ConversationPicture[];
  current: number;
  onOpen: (i: number) => void;
  lang?: string;
}) {
  const t = useTranslations("ev");
  const strip = useRef<HTMLDivElement>(null);
  const n = pictures.length;

  /* bring the relevant thumbnail into view (no smooth scroll: it is where the step starts) */
  useLayoutEffect(() => {
    const el = strip.current;
    const item = el?.children[current] as HTMLElement | undefined;
    if (!el || !item) return;
    const target = item.offsetLeft - el.offsetLeft - (el.clientWidth - item.offsetWidth) / 2;
    el.scrollLeft = Math.max(0, target);
  }, [current]);

  if (n === 1) {
    const p = pictures[0];
    return (
      <div className="cvp-qpics cvp-qpics--single">
        <button
          type="button"
          className="cvp-qpics__one"
          onClick={() => onOpen(0)}
          aria-label={`${t("player.openPicture")}: ${p.alt}`}
          lang={lang}
        >
          <span className="cvp-qpics__frame">
            <Picture src={p.src} eager />
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className="cvp-qpics">
      <p className="t-foot t-soft ds-num cvp-qpics__label">{t("player.pictureOf", { n: current + 1, total: n })}</p>
      <div ref={strip} className="cvp-qpics__strip" role="group" aria-label={t("player.pictures")}>
        {pictures.map((p, i) => (
          <button
            key={p.src}
            type="button"
            className={["cvp-qpics__thumb", i === current && "is-current"].filter(Boolean).join(" ")}
            onClick={() => onOpen(i)}
            aria-label={`${t("player.pictureOf", { n: i + 1, total: n })}: ${p.alt}`}
            aria-current={i === current ? "true" : undefined}
            lang={lang}
          >
            <span className="cvp-qpics__frame">
              <Picture src={p.src} eager />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Full-bleed viewer (DESIGN §6.22): --bg backdrop (never black), picture contained, close top-left,
 * pinch-zoom allowed by the page viewport, ←/→ and the pager arrows switch pictures, Esc closes.
 * Portalled into #ev-portal (inside `.ev`), modal (focus trap, the app behind it inert).
 */
export function PictureViewer({
  open,
  pictures,
  index,
  onIndex,
  onClose,
  lang,
}: {
  open: boolean;
  pictures: ConversationPicture[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  lang?: string;
}) {
  const t = useTranslations("ev");
  const client = useIsClient();
  const { mounted } = usePresence(open, 150);
  const panelRef = useRef<HTMLDivElement>(null);
  // first focusable in the panel = the close button
  useModal({ open: open && mounted && client, onClose, panelRef });
  if (!mounted || !client) return null;
  const n = pictures.length;
  const p = pictures[Math.min(index, n - 1)];
  const onKey = (e: ReactKeyboardEvent) => {
    if (e.key === "ArrowRight" && index < n - 1) onIndex(index + 1);
    else if (e.key === "ArrowLeft" && index > 0) onIndex(index - 1);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  return createPortal(
    <div
      ref={panelRef}
      className={open ? "cvp-viewer" : "cvp-viewer is-leaving"}
      role="dialog"
      aria-modal="true"
      aria-label={t("player.pictureViewer")}
      tabIndex={-1}
      onKeyDown={onKey}
    >
      <div className="cvp-viewer__bar">
        <IconButton icon="close" label={t("common.close")} onClick={onClose} />
        {n > 1 && (
          <p className="cvp-viewer__count t-foot t-soft ds-num" aria-live="polite">
            {t("player.pictureOf", { n: index + 1, total: n })}
          </p>
        )}
      </div>
      <div className="cvp-viewer__stage" lang={lang}>
        <Picture key={p.src} src={p.src} alt={p.alt} eager />
      </div>
      {n > 1 && (
        <div className="cvp-viewer__pager">
          <IconButton
            icon="chevron-left"
            look="round"
            label={t("player.picturePrev")}
            disabled={index === 0}
            onClick={() => onIndex(index - 1)}
          />
          <IconButton
            icon="chevron-right"
            look="round"
            label={t("player.pictureNext")}
            disabled={index === n - 1}
            onClick={() => onIndex(index + 1)}
          />
        </div>
      )}
    </div>,
    getPortalRoot(),
  );
}
