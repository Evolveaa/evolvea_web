"use client";

import { useEffect } from "react";
import { hideKeyboard } from "@/lib/native/bridge";
import { installKeyboard } from "@/lib/ui/keyboard";

/** Mounted once in IosRoot: tap outside or drag closes the on-screen keyboard, `data-kb` / `--kb` describe it (lib/ui/keyboard.ts). */
export function Keyboard() {
  useEffect(() => installKeyboard(hideKeyboard), []);
  return null;
}
