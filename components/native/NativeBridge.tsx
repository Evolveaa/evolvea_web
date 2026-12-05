"use client";

import { useEffect } from "react";
import { installNativeBridge } from "@/lib/native/bridge";

/** Mounted once in the DS root: wires the native shell (no-op in a normal browser). */
export function NativeBridge() {
  useEffect(() => installNativeBridge(), []);
  return null;
}
