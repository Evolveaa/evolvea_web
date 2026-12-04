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

function ToastView({ item, onClose, closeLabel }: { item: ToastItem; onClose: () => void; closeLabel: string }) {
  const duration = item.duration ?? 5000;
  const paused = useRef(false);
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
    return () => window.clearInterval(iv);
  }, [duration, item.leaving]);
  return (
    <div
      className={item.leaving ? "toast is-leaving" : "toast"}
      onPointerEnter={() => (paused.current = true)}
      onPointerLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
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
export function Toasts() {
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
    <div className="toasts" role="status" aria-live="polite" aria-atomic="false">
      {list.map((item) => (
        <ToastView key={item.id} item={item} onClose={() => dismissToast(item.id)} closeLabel={t("toast.dismiss")} />
      ))}
    </div>
  );
}
