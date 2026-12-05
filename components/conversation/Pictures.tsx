"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Disclosure, Group, IconButton, reducedMotion, useIsClient, useModal, usePresence } from "@/components/ds";
import { V2Icon } from "@/components/v2";
import type { ConversationPicture } from "@/lib/conversation/types";
import { getPortalRoot } from "@/lib/ui/portal";
import { RichText } from "./RichText";

/** The illustrations are 800 × 600 SVGs with their own light ground (kept in dark mode, dimmed by `v2-pic`). */
function Picture({ src, alt = "", eager }: { src: string; alt?: string; eager?: boolean }) {
  return (
    <Image
      className="v2-pic"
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
 * Pager dots under the picture frame: one button per picture (visual 6 px, 44 px tall hit area). The parent
 * taps; nothing moves by itself.
 */
function Dots({ pictures, index, onGo }: { pictures: ConversationPicture[]; index: number; onGo: (i: number) => void }) {
  const t = useTranslations("evPlayer");
  return (
    <span className="cvp-dots">
      {pictures.map((p, i) => (
        <button
          key={p.src}
          type="button"
          className={i === index ? "cvp-dots__dot is-on" : "cvp-dots__dot"}
          aria-label={t("showPictureN", { n: i + 1 })}
          aria-current={i === index ? "true" : undefined}
          onClick={() => onGo(i)}
        >
          <i />
        </button>
      ))}
    </span>
  );
}

function Caption({ index, total }: { index: number; total: number }) {
  const t = useTranslations("evPlayer");
  return (
    <p className="cvp-cap__text ds-num" aria-live="polite">
      {total > 1 ? t("pictureCaption", { n: index + 1, total }) : t("pictureCaptionOne")}
    </p>
  );
}

function ExpandButton({ onClick }: { onClick: () => void }) {
  const t = useTranslations("evPlayer");
  return (
    <button type="button" className="cvp-expand" onClick={onClick} aria-label={t("expandPicture")} aria-haspopup="dialog">
      <V2Icon name="image" size="s" />
    </button>
  );
}

/**
 * Stimulus step of a picture exercise (SPEC §4 Player): horizontal scroll-snap panels (touch swipe is native)
 * inside the area-tint frame, each picture on a white mat; "Obrázok 1 z 5 · ukážte dieťaťu" + pager dots below,
 * round arrows on desktop, keyboard ←/→ on the focused carousel, tap a panel (or the expand button) → full-screen
 * viewer (owned by the player).
 */
export function PictureCarousel({
  pictures,
  index,
  onIndex,
  onOpen,
  lang,
}: {
  pictures: ConversationPicture[];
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
      <div className="cvp-frame">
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
              <span className="cvp-mat">
                <Picture src={p.src} eager={i === index} />
              </span>
            </button>
          ))}
        </div>
        <ExpandButton onClick={() => onOpen(index)} />
      </div>

      <div className="cvp-cap">
        <Caption index={index} total={n} />
        {many && (
          <>
            <Dots pictures={pictures} index={index} onGo={(i) => go(i)} />
            <span className="cvp-cap__arrows">
              <IconButton
                icon="chevron-left"
                look="round"
                label={t("player.picturePrev")}
                disabled={index === 0}
                onClick={() => go(index - 1)}
              />
              <IconButton
                icon="chevron-right"
                look="round"
                label={t("player.pictureNext")}
                disabled={index === n - 1}
                onClick={() => go(index + 1)}
              />
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/** "Opis obrázka" of the picture on show (parent only), collapsed. Lives under the title in the read column. */
export function PictureDescription({ text, general, lang }: { text: string; general: string; lang?: string }) {
  const t = useTranslations("ev");
  return (
    <Group className="cvp-pics__desc">
      <Disclosure title={t("player.pictureDescription")} level={2}>
        <div lang={lang}>
          <RichText text={text} />
          {general && <RichText text={general} />}
        </div>
      </Disclosure>
    </Group>
  );
}

/**
 * The picture for the child during a question (SPEC §4 Player): the one the question talks about on a white mat in the
 * area-tint frame, an expand button (one tap → full screen), "Obrázok 2 z 6 · ukážte dieťaťu" and pager dots that
 * let the parent show another picture (never automatic). Remount with a `key` per question so `current` is the start.
 */
export function QuestionPicture({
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
  const n = pictures.length;
  const [shown, setShown] = useState(Math.min(current, n - 1));
  const p = pictures[shown];
  return (
    <div className="cvp-pics">
      <div className="cvp-frame">
        <button
          type="button"
          className="cvp-pics__panel cvp-pics__panel--one"
          onClick={() => onOpen(shown)}
          aria-label={`${t("player.openPicture")}: ${p.alt}`}
          lang={lang}
        >
          <span className="cvp-mat">
            <Picture key={p.src} src={p.src} eager />
          </span>
        </button>
        <ExpandButton onClick={() => onOpen(shown)} />
      </div>
      <div className="cvp-cap">
        <Caption index={shown} total={n} />
        {n > 1 && <Dots pictures={pictures} index={shown} onGo={setShown} />}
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
