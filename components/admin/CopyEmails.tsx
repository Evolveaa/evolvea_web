"use client";

import { useState } from "react";

/** Copies every e-mail matching the current search (fetched from the export route), one per line. */
export function CopyEmails({ q, count }: { q: string; count: number }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "fail">("idle");

  async function copy() {
    setState("busy");
    try {
      const url = `/admin/cakacia-listina/export?format=emails${q ? `&q=${encodeURIComponent(q)}` : ""}`;
      const text = fetch(url, { cache: "no-store" }).then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.text();
      });
      // Safari only allows the write inside the click: hand it a promise of the text instead of awaiting the fetch first.
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": text.then((t) => new Blob([t], { type: "text/plain" })) })]);
      } else {
        await navigator.clipboard.writeText(await text);
      }
      setState("done");
    } catch {
      setState("fail");
    }
    setTimeout(() => setState("idle"), 2500);
  }

  return (
    <button type="button" className="ap-adm-btn" onClick={copy} disabled={state === "busy" || count === 0}>
      {state === "done" ? `Skopírované (${count})` : state === "fail" ? "Kopírovanie zlyhalo" : "Kopírovať e-maily"}
      <span className="ap-adm-sr" role="status" aria-live="polite">{state === "done" ? "E-maily sú v schránke" : ""}</span>
    </button>
  );
}
