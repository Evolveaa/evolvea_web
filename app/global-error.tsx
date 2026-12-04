"use client";

import "@/styles/ds/screens/state.css";
import { useSyncExternalStore } from "react";

// Catastrophic errors that break the root layout render here, so this screen
// ships its own <html>/<body> and cannot use next-intl, fonts or DS tokens. It
// mirrors the calm DS empty state with literal values (styles/ds/screens/state.css)
// and follows the system theme. The language comes from the NEXT_LOCALE cookie.
const TEXT = {
  sk: { title: "Niečo sa nepodarilo", body: "Prepáčte, aplikáciu sa nepodarilo načítať. Skúste to prosím znova.", retry: "Skúsiť znova" },
  en: { title: "Something went wrong", body: "Sorry, the app could not be loaded. Please try again.", retry: "Try again" },
  de: { title: "Etwas ist schiefgelaufen", body: "Entschuldigung, die App konnte nicht geladen werden. Bitte versuchen Sie es noch einmal.", retry: "Erneut versuchen" },
} as const;
type Lang = keyof typeof TEXT;

function readLang(): Lang {
  const m = /(?:^|;\s*)NEXT_LOCALE=(sk|en|de)(?:;|$)/.exec(document.cookie);
  return (m?.[1] as Lang | undefined) ?? "sk";
}
const subscribe = () => () => {};

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  const lang = useSyncExternalStore(subscribe, readLang, () => "sk" as Lang);
  const t = TEXT[lang];
  return (
    <html lang={lang}>
      <body className="sv-ge">
        <main className="sv-ge__box">
          <h1 className="sv-ge__title">{t.title}</h1>
          <p className="sv-ge__body">{t.body}</p>
          <button type="button" className="sv-ge__button" onClick={() => reset()}>
            {t.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
