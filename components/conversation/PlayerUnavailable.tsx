import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/ds";

/**
 * Calm full-screen fallback of the player routes when an exercise's content
 * cannot be read (a corrupted legacy descriptor or a missing conversation
 * bundle). DS empty-state look, one way back. Server component.
 */
export default async function PlayerUnavailable({ preview = false, href }: { preview?: boolean; href: string }) {
  const t = await getTranslations("evPlayer");
  return (
    <div className="l-screen">
      <main id="main" className="l-column" style={{ flex: "1 0 auto", display: "grid", placeItems: "center", padding: "calc(var(--safe-top) + 48px) 0 calc(var(--safe-bottom) + 48px)" }}>
        <EmptyState
          icon="info"
          level={1}
          title={t("broken.title")}
          body={t("broken.lead")}
          action={{ label: preview ? t("broken.closePreview") : t("broken.back"), href }}
        />
      </main>
    </div>
  );
}
