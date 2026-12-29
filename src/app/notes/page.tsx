import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { EnTete } from "@/components/EnTete";
import { PageNotes } from "@/components/suivi/PageNotes";
import { getProfilCourant } from "@/lib/auth";

// L'élève voit ses notes et ses moyennes, sans pouvoir les changer
export default async function MesNotes({ searchParams }: PageProps<"/notes">) {
  const profil = await getProfilCourant();
  if (profil?.role !== "eleve") redirect("/admin/notes");
  const t = await getTranslations("Notes");
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <h1 className="text-2xl font-bold">{t("mesNotes")}</h1>
      <PageNotes eleveId={profil.id} choix={(await searchParams).t} admin={false} base="/notes" />
    </div>
  );
}
