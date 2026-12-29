import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { EnTete } from "@/components/EnTete";
import { ListeExamens } from "@/components/suivi/ListeExamens";
import { carte } from "@/components/ui";
import { getProfilCourant } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { examensPrepares } from "@/lib/suivi";

export default async function MesExamens() {
  const profil = await getProfilCourant();
  if (profil?.role !== "eleve") redirect("/admin/examens");
  const t = await getTranslations("Examens");
  const examens = (await examensPrepares(await createClient(), profil.id)) ?? [];
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <h1 className="text-2xl font-bold">{t("mesExamens")}</h1>
      {examens.length > 0 ? <ListeExamens examens={examens} /> : <p className={`${carte} text-muted`}>{t("aucun")}</p>}
    </div>
  );
}
