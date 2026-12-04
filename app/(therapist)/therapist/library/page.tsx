import { getTranslations } from "next-intl/server";
import { Button, Note } from "@/components/ds";
import LibraryBrowser, { type LibraryRow } from "@/components/therapist/LibraryBrowser";
import PageHeader from "@/components/therapist/PageHeader";
import { getLibrary } from "@/lib/data/therapist";
import { getSessionProfile } from "@/lib/data/user";
import { contentFacts } from "@/lib/therapist/library";

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const [t, tt, session, library, { saved }] = await Promise.all([
    getTranslations("therapist.library"),
    getTranslations("evTherapist.library"),
    getSessionProfile(),
    getLibrary(),
    searchParams,
  ]);
  if (!session) return null;

  const rows: LibraryRow[] = library.map((e) => ({
    id: e.id,
    title: e.title,
    domain: e.domain,
    modality: e.modality,
    difficulty: e.difficulty,
    duration_minutes: e.duration_minutes,
    age_min: e.age_min,
    age_max: e.age_max,
    summary: e.summary,
    is_builtin: e.is_builtin,
    is_active: e.is_active,
    mine: e.created_by === session.profile.id,
    ...contentFacts(e.content, e.is_builtin),
  }));
  const conversations = rows.filter((r) => r.kind === "conversation").length;
  const builtIn = rows.filter((r) => r.is_builtin && r.kind !== "conversation").length;

  return (
    <>
      <PageHeader
        title={t("pageTitle")}
        lede={conversations > 0 ? tt("lede", { builtIn, conversations }) : tt("ledeNoConv", { builtIn })}
        actions={
          <Button href="/therapist/library/new" size="compact" icon="plus" block={false}>
            {t("create")}
          </Button>
        }
      />

      {saved && (
        <Note icon="tick" role="status">
          {t("savedBanner")}
        </Note>
      )}

      <LibraryBrowser exercises={rows} />

      <p className="tp-footnote t-foot t-soft">{t("methodNote")}</p>
      {conversations > 0 && <p className="tp-footnote t-foot t-soft">{tt("domainNote")}</p>}
    </>
  );
}
