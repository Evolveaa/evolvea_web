"use client";

import { useRef, type KeyboardEvent } from "react";
import { useTranslations } from "next-intl";
import { ChildAvatar } from "@/components/v2/Avatars";
import { V2Icon } from "@/components/v2/V2Icon";
import { AVATAR_KEYS } from "@/lib/parent/avatar";

/**
 * Pick one of the six child avatars (the icon blue and the five area inks). A radio group: roving tabindex, arrows
 * move and select. The choice is saved as a short key ("a1".."a6") in `children.avatar`.
 */
export function ProfileAvatarPicker({ value, onChange, label }: { value: number; onChange: (variant: number) => void; label?: string }) {
  const t = useTranslations("evParent.profile.edit");
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const n = AVATAR_KEYS.length;
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i + n - 1) % n;
    if (next < 0) return;
    e.preventDefault();
    refs.current[next]?.focus();
    onChange(next);
  };
  return (
    <div className="v2-pf-avs" role="radiogroup" aria-label={label ?? t("avatar")}>
      {AVATAR_KEYS.map((key, i) => (
        <button
          key={key}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="radio"
          aria-checked={i === value}
          aria-label={t("avatarN", { n: i + 1 })}
          tabIndex={i === value ? 0 : -1}
          className="v2-pf-avs__opt"
          onClick={() => onChange(i)}
          onKeyDown={(e) => onKey(e, i)}
        >
          <ChildAvatar variant={i} size="m" />
          {i === value && (
            <span className="v2-pf-avs__tick" aria-hidden="true">
              <V2Icon name="check" size="xs" />
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
