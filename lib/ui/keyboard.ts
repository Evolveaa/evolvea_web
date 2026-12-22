/**
 * The on-screen keyboard of a phone, one behaviour everywhere (sign-in, onboarding, child forms, sheets):
 *
 *  - it goes away the way it does in any iOS app: tap outside the field, or drag the page. WebKit keeps the focus (and
 *    the keyboard) when the tapped spot is not focusable, and the native shell has no "Done" bar above the keyboard,
 *    so without this the parent could not close it at all;
 *  - while it is up, <html data-kb> is set and `--kb` is the part of the page it covers (0 when the web view itself was
 *    resized), so layouts can tighten and fixed sheets can move above it.
 *
 * Only for touch input; a mouse or a hardware keyboard changes nothing.
 */

const TEXT_INPUT = /^(text|email|password|search|tel|url|number)$/;

/** Does focusing this element open the on-screen keyboard? */
export function opensKeyboard(el: Pick<Element, "tagName"> | null | undefined): boolean {
  if (!el) return false;
  if (el.tagName === "TEXTAREA") return true;
  if (el.tagName === "INPUT") return TEXT_INPUT.test((el as HTMLInputElement).type || "text");
  return (el as HTMLElement).isContentEditable === true;
}

/** How much of the layout viewport the keyboard covers; small differences are browser bars, not a keyboard. */
export function coveredHeight(layoutHeight: number, visualHeight: number, offsetTop: number): number {
  const covered = Math.round(layoutHeight - visualHeight - offsetTop);
  return covered > 80 ? covered : 0;
}

/** Finger travel (px) that counts as a drag, not as a shaky tap. */
const DRAG = 10;
/** A finger that rests this long (ms) in a field is moving the caret. */
const HOLD = 300;
/** A tap on one of these does its own thing (submit, eye, link): closing the keyboard first would move it from under the finger. */
const CONTROL = "a, button, input, textarea, select, label, [role='button'], [role='radio'], [contenteditable='true']";

export function installKeyboard(hideNative: () => void = () => {}): () => void {
  const html = document.documentElement;
  const vv = window.visualViewport;
  let start: { x: number; y: number; at: number; inField: boolean; control: boolean } | null = null;
  let coarse = false;
  let mouseDown = false;

  const field = () => (opensKeyboard(document.activeElement) ? (document.activeElement as HTMLElement) : null);
  const dismiss = () => {
    const el = field();
    if (!el) return;
    el.blur();
    hideNative();
  };
  const sync = () => {
    if (mouseDown) return; // a layout change between mousedown and mouseup would swallow the click
    const open = coarse && !!field();
    html.toggleAttribute("data-kb", open);
    const kb = open && vv ? coveredHeight(window.innerHeight, vv.height, vv.offsetTop) : 0;
    html.style.setProperty("--kb", `${kb}px`);
  };
  // focus moves from one field to the next: wait for the new one, so the layout does not jump in between
  let raf = 0;
  const later = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(sync);
  };

  // the last pointer decides: a mouse after a touch (touch laptop, iPad with a trackpad) is a mouse again
  const onPointer = (e: PointerEvent) => {
    const down = e.type === "pointerdown";
    if (down) coarse = e.pointerType !== "mouse";
    mouseDown = down && e.pointerType === "mouse";
    if (!down) later();
  };
  const onStart = (e: TouchEvent) => {
    const t = e.touches[0];
    const el = e.target instanceof Element ? e.target : null;
    start = e.touches.length === 1 && t ? { x: t.clientX, y: t.clientY, at: e.timeStamp, inField: opensKeyboard(el), control: !!el?.closest(CONTROL) } : null;
  };
  const onMove = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!start || !t || !field()) return;
    const dy = t.clientY - start.y;
    // a long press inside a field moves the caret (or selects) and may drift: only a quick vertical drag is a scroll
    if (start.inField && e.timeStamp - start.at > HOLD) return;
    if (Math.abs(dy) > (start.inField ? DRAG * 2 : DRAG) && Math.abs(dy) > Math.abs(t.clientX - start.x)) {
      start = null;
      dismiss();
    }
  };
  const onEnd = () => {
    if (start && !start.control) dismiss();
    start = null;
  };
  const onCancel = () => {
    start = null;
  };

  document.addEventListener("pointerdown", onPointer, true);
  document.addEventListener("pointerup", onPointer, true);
  document.addEventListener("pointercancel", onPointer, true);
  document.addEventListener("touchstart", onStart, { passive: true });
  document.addEventListener("touchmove", onMove, { passive: true });
  document.addEventListener("touchend", onEnd, { passive: true });
  document.addEventListener("touchcancel", onCancel, { passive: true });
  document.addEventListener("focusin", later);
  document.addEventListener("focusout", later);
  vv?.addEventListener("resize", later);
  vv?.addEventListener("scroll", later);
  return () => {
    cancelAnimationFrame(raf);
    document.removeEventListener("pointerdown", onPointer, true);
    document.removeEventListener("pointerup", onPointer, true);
    document.removeEventListener("pointercancel", onPointer, true);
    document.removeEventListener("touchstart", onStart);
    document.removeEventListener("touchmove", onMove);
    document.removeEventListener("touchend", onEnd);
    document.removeEventListener("touchcancel", onCancel);
    document.removeEventListener("focusin", later);
    document.removeEventListener("focusout", later);
    vv?.removeEventListener("resize", later);
    vv?.removeEventListener("scroll", later);
    html.removeAttribute("data-kb");
    html.style.removeProperty("--kb");
  };
}
