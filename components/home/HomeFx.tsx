"use client";

import { useEffect } from "react";

const EASE = "cubic-bezier(.16,1,.3,1)";

/**
 * Entrance animation for "/" (port of the mockup's reveal + count-up):
 *   [data-line]  headline lines that slide up on load
 *   [data-r]     blocks that fade + rise (the number is a 75 ms stagger step)
 *   [data-count] numbers that count up from 0
 * Unlike components/landing/LandingFx, the inline transform/transition are removed
 * once a block is shown, so hover lifts and box-shadow transitions keep working.
 * Everything already in view is revealed deterministically (no observer needed),
 * and prefers-reduced-motion / ?static=1 skip all of it.
 */
export default function HomeFx() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".hm");
    const params = new URLSearchParams(location.search);
    const isStatic = params.has("static");
    if (isStatic) root?.classList.add("hm-static");
    const reduced = isStatic || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!root) return;
    const timers: number[] = [];

    // the header "Čakacia listina" pill and /#zoznam (e.g. from /register): bring the hero card to the middle and focus the e-mail field
    const jump = () => {
      const card = root.querySelector<HTMLElement>("#zoznam");
      if (!card) return;
      card.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      const input = card.querySelector<HTMLInputElement>("input[type=email]");
      if (input) timers.push(window.setTimeout(() => input.focus({ preventScroll: true }), reduced ? 0 : 450));
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest("[data-jump]");
      if (!a || !root.contains(a)) return;
      e.preventDefault();
      jump();
    };
    document.addEventListener("click", onClick);
    if (location.hash === "#zoznam") timers.push(window.setTimeout(jump, 60));

    if (reduced || typeof IntersectionObserver !== "function") {
      return () => {
        document.removeEventListener("click", onClick);
        timers.forEach(clearTimeout);
      };
    }

    const lines = Array.from(root.querySelectorAll<HTMLElement>("[data-line]"));
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-r]"));
    const nums = Array.from(root.querySelectorAll<HTMLElement>("[data-count]"));

    lines.forEach((el) => (el.style.transform = "translateY(115%)"));
    items.forEach((el) => {
      el.style.opacity = "0";
      el.style.transform = "translateY(24px)";
    });
    nums.forEach((el) => (el.textContent = "0"));

    const show = (el: HTMLElement) => {
      const d = (Number(el.dataset.r) || 0) * 75;
      el.style.transition = `opacity .65s ${EASE} ${d}ms, transform .65s ${EASE} ${d}ms`;
      el.style.opacity = "1";
      el.style.transform = "none";
      timers.push(
        window.setTimeout(() => {
          el.style.opacity = "";
          el.style.transform = "";
          el.style.transition = "";
        }, 800 + d),
      );
    };
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            io.unobserve(e.target);
            show(e.target as HTMLElement);
          }
        }),
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" },
    );

    const count = (el: HTMLElement) => {
      const target = Number(el.dataset.count) || 0;
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / 1000);
        el.textContent = String(Math.round((1 - (1 - p) ** 3) * target));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      timers.push(window.setTimeout(() => (el.textContent = String(target)), 1500));
    };
    const cio = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            cio.unobserve(e.target);
            count(e.target as HTMLElement);
          }
        }),
      { threshold: 0.35 },
    );

    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      lines.forEach((el, i) => {
        el.style.transition = `transform .85s ${EASE} ${120 + i * 110}ms`;
        el.style.transform = "none";
      });
      items.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) show(el);
        else io.observe(el);
      });
      nums.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) count(el);
        else cio.observe(el);
      });
    };
    const raf = requestAnimationFrame(() => requestAnimationFrame(go));
    timers.push(window.setTimeout(go, 600));

    return () => {
      document.removeEventListener("click", onClick);
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      io.disconnect();
      cio.disconnect();
    };
  }, []);

  return null;
}
