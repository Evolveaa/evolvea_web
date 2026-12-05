"use client";

import { useState } from "react";
import { Button, Sheet } from "@/components/ds";
import { Segmented } from "@/components/v2/Segmented";
import type { Tier } from "@/lib/conversation/types";

/** Interactive pieces of the gallery (client). Labels are QA-only. */
export function TierSegmentedDemo() {
  const [v, setV] = useState<Tier | null>("needs");
  return (
    <Segmented<Tier>
      label="Child's answer"
      value={v}
      onChange={setV}
      options={[
        { value: "strong", label: "Strong", glyph: "strong" },
        { value: "partial", label: "Partial", glyph: "partial" },
        { value: "needs", label: "Needs support", glyph: "needs" },
      ]}
    />
  );
}

export function CompactSegmentedDemo() {
  const [v, setV] = useState("light");
  return (
    <Segmented
      variant="compact"
      label="Appearance"
      value={v}
      onChange={setV}
      options={[
        { value: "light", label: "Light" },
        { value: "dark", label: "Dark" },
        { value: "auto", label: "Auto" },
      ]}
    />
  );
}

export function SheetDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" block={false} onClick={() => setOpen(true)}>
        Open sheet
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Sheet title" footer={<Button onClick={() => setOpen(false)}>Done</Button>}>
        <p>Sheet body. Rises and fades in 260 ms after the tap; nothing moves by itself.</p>
      </Sheet>
    </>
  );
}
