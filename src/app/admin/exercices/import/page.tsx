import { getTranslations } from "next-intl/server";
import { EnTete } from "@/components/EnTete";
import { matieresDisponibles, traductionDisponible } from "@/lib/exercices";
import { createClient } from "@/lib/supabase/server";
import type { Chapitre } from "@/lib/types";
import { ImportRapide } from "./ImportRapide";

export default async function PageImport() {
  const t = await getTranslations("Import");
  const supabase = await createClient();
  const [{ data: chapitres }, { data: exercices }, migration, migrationMatieres] = await Promise.all([
    supabase.from("chapitres").select("*"),
    supabase.from("exercices").select("titre"),
    traductionDisponible(supabase),
    matieresDisponibles(supabase),
  ]);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <h1 className="text-2xl font-bold">{t("titre")}</h1>
      <ImportRapide
        chapitres={(chapitres ?? []) as Chapitre[]}
        titres={(exercices ?? []).map((e) => e.titre)}
        traductionPossible={migration !== false}
        matieresPossibles={migrationMatieres !== false}
      />
    </div>
  );
}
