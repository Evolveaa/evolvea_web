"use client";

import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useId, useRef, useSyncExternalStore } from "react";
import { Icon } from "./Icon";

/* ---------------------------------------------------------------------------
   Tiny toast store (module singleton). Anywhere on the client:
     showToast(t("summary.saved"))
   The store survives client navigations between layouts, so a toast shown
   right before router.replace() appears on the next screen (REDESIGN R7).
   --------------------------------------------------------------------------- */

export interface ToastAction {
  label: string;
  onClick: () => void;
}
export interface ToastOptions {
  action?: ToastAction;
  /** ms before auto-dismiss (default 5000); 0 = stays until closed */
  duration?: number;
  /** error toast: stays until closed unless a duration is given */
  error?: boolean;
}
interface ToastItem extends ToastOptions {
  id: number;
  text: string;
  leaving: boolean;
}

const FADE_MS = 180;
let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const EMPTY: ToastItem[] = [];

/** Show a toast (DESIGN.md §6.27). Returns its id (for dismissToast). */
export function showToast(text: string, opts: ToastOptions = {}): number {
  const id = nextId++;
  // one transient message at a time keeps it calm; a sticky one (duration 0) stays
  const sticky = (t: ToastItem) => t.duration === 0;
  const next: ToastItem = { id, text, leaving: false, ...opts };
  items = [...items.map((t) => (sticky(t) ? t : { ...t, leaving: true })), next];
  emit();
  window.setTimeout(() => {
    items = items.filter((t) => !t.leaving || t.id === id || t.duration === 0);
    emit();
  }, FADE_MS);
  return id;
}

export function dismissToast(id: number) {
  if (!items.some((t) => t.id === id && !t.leaving)) return;
  items = items.map((t) => (t.id === id ? { ...t, leaving: true } : t));
  emit();
  window.setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    emit();
  }, FADE_MS);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

/* Only one host renders (DsRoot mounts one; a second <Toasts/> stays silent). */
let hosts: string[] = [];
const hostListeners = new Set<() => void>();
const subscribeHosts = (l: () => void) => {
  hostListeners.add(l);
  return () => {
    hostListeners.delete(l);
  };
};

/* --------------------------------------------------------------------------- */

function ToastView({ item, onClose, closeLabel, ios }: { item: ToastItem; onClose: () => void; closeLabel: string; ios?: boolean }) {
  // errors and toasts with an action must stay until closed; only plain info auto-dismisses
  const duration = item.duration ?? (item.action || item.error ? 0 : 5000);
  const paused = useRef(false);
  const hovered = useRef(false);
  const focused = useRef(false);
  const hidden = useRef(false);
  const sync = () => {
    paused.current = hovered.current || focused.current || hidden.current;
  };
  const close = useEffectEvent(() => onClose());
  useEffect(() => {
    if (!duration || item.leaving) return;
    let left = duration;
    const step = 250;
    const iv = window.setInterval(() => {
      if (paused.current) return;
      left -= step;
      if (left <= 0) {
        window.clearInterval(iv);
        close();
      }
    }, step);
    const onVis = () => {
      hidden.current = document.visibilityState === "hidden" || !document.hasFocus();
      sync();
    };
    window.addEventListener("blur", onVis);
    window.addEventListener("focus", onVis);
    document.addEventListener("visibilitychange", onVis);
    onVis();
    return () => {
      window.clearInterval(iv);
      window.removeEventListener("blur", onVis);
      window.removeEventListener("focus", onVis);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [duration, item.leaving]);
  if (ios) {
    return (
      <div
        className={["ap-toast", item.error && "ap-toast--error", item.leaving && "is-leaving"].filter(Boolean).join(" ")}
        onPointerEnter={() => { hovered.current = true; sync(); }}
        onPointerLeave={() => { hovered.current = false; sync(); }}
      >
        <span>{item.text}</span>
        {item.action && (
          <button
            type="button"
            onClick={() => {
              item.action!.onClick();
              onClose();
            }}
          >
            {item.action.label}
          </button>
        )}
        {duration === 0 && (
          <button type="button" aria-label={closeLabel} onClick={onClose}>
            ×
          </button>
        )}
      </div>
    );
  }
  return (
    <div
      className={item.leaving ? "toast is-leaving" : "toast"}
      onPointerEnter={() => { hovered.current = true; sync(); }}
      onPointerLeave={() => { hovered.current = false; sync(); }}
      onFocus={() => { focused.current = true; sync(); }}
      onBlur={() => { focused.current = false; sync(); }}
    >
      <span className="toast__text">{item.text}</span>
      {item.action && (
        <button
          type="button"
          className="toast__action"
          onClick={() => {
            item.action!.onClick();
            onClose();
          }}
        >
          {item.action.label}
        </button>
      )}
      <button type="button" className="toast__close" aria-label={closeLabel} onClick={onClose}>
        <Icon name="close" size={18} />
      </button>
    </div>
  );
}

/**
 * Toast host. DsRoot renders one inside every `.ev` root, so screens only call
 * showToast(). Sits 12px above the phone tab bar / bottom dock, else 16px above
 * the safe area (components.css).
 */
export function Toasts({ ios = false }: { ios?: boolean } = {}) {
  const t = useTranslations("ev");
  const hostId = useId();
  const list = useSyncExternalStore(subscribe, () => items, () => EMPTY);
  const primary = useSyncExternalStore(subscribeHosts, () => hosts[0] ?? null, () => null);
  useEffect(() => {
    hosts = [...hosts, hostId];
    hostListeners.forEach((l) => l());
    return () => {
      hosts = hosts.filter((h) => h !== hostId);
      hostListeners.forEach((l) => l());
    };
  }, [hostId]);
  if (primary !== hostId) return null;
  return (
    <div className={ios ? "ap-toasts" : "toasts"} role="status" aria-live="polite" aria-atomic="false">
      {list.map((item) => (
        <ToastView key={item.id} item={item} ios={ios} onClose={() => dismissToast(item.id)} closeLabel={t("toast.dismiss")} />
      ))}
    </div>
  );
}
