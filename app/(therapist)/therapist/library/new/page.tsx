import { getTranslations } from "next-intl/server";
import ExerciseForm from "@/components/therapist/ExerciseForm";
import PageHeader from "@/components/therapist/PageHeader";

export default async function NewExercisePage() {
  const t = await getTranslations("therapist.exerciseForm");
  return (
    <div className="tp-page-narrow">
      <PageHeader back={{ href: "/therapist/library", label: t("backToLibrary") }} title={t("newTitle")} lede={t("newLead")} />
      <ExerciseForm />
    </div>
  );
}
