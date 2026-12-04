/**
 * Portal target for sheets, dialogs and full-bleed viewers. DsRoot renders
 * `<div id="ev-portal">` inside the `.ev` root, so portalled content gets the
 * scoped DS styles and tokens. Falls back to <body> outside a DS root.
 * Client-only: call it from effects/handlers or after mount.
 */
export const PORTAL_ID = "ev-portal";
export const APP_ROOT_ID = "ev-app";

export function getPortalRoot(): HTMLElement {
  return document.getElementById(PORTAL_ID) ?? document.body;
}

/** The DS app subtree (made inert while a modal is open). */
export function getAppRoot(): HTMLElement | null {
  return document.getElementById(APP_ROOT_ID);
}
