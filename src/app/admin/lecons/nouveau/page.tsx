import { getTranslations } from "next-intl/server";
import { EnTete } from "@/components/EnTete";
import { langueParDefaut, matiereDe } from "@/lib/matieres";
import { createClient } from "@/lib/supabase/server";
import type { Chapitre } from "@/lib/types";
import { EditeurLecon } from "../EditeurLecon";

export default async function PageNouvelleLecon({ searchParams }: PageProps<"/admin/lecons/nouveau">) {
  const choix = (await searchParams).matiere;
  const matiere = matiereDe({ matiere: typeof choix === "string" ? choix : null });
  const t = await getTranslations("Lecons");
  const supabase = await createClient();
  const { data: chapitres } = await supabase.from("chapitres").select("*").order("ordre").order("nom");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <h1 className="text-2xl font-bold">{t("nouvelle")}</h1>
      <EditeurLecon
        initial={{
          titre: "",
          contenu: "",
          matiere,
          chapitre_id: null,
          langue: langueParDefaut(matiere),
          publie: false,
          traduction: { titre: "", contenu: "" },
        }}
        chapitres={(chapitres ?? []) as Chapitre[]}
      />
    </div>
  );
}
