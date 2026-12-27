import { getTranslations } from "next-intl/server";
import { EnTete } from "@/components/EnTete";
import { textesVides } from "@/lib/importExercice";
import { langueParDefaut, matiereDe } from "@/lib/matieres";
import { createClient } from "@/lib/supabase/server";
import type { Chapitre, ExerciceEdition } from "@/lib/types";
import { EditeurExercice } from "../EditeurExercice";

export default async function PageNouvelExercice({ searchParams }: PageProps<"/admin/exercices/nouveau">) {
  const { matiere: choix, type } = await searchParams;
  const t = await getTranslations("Editeur");
  const supabase = await createClient();
  const { data: chapitres } = await supabase.from("chapitres").select("*").order("ordre").order("nom");

  const matiere = matiereDe({ matiere: typeof choix === "string" ? choix : null });
  const vide: ExerciceEdition = {
    titre: "",
    type: type === "sujet" ? "sujet" : "exercice",
    matiere,
    chapitre_id: null,
    difficulte: 2,
    langue: langueParDefaut(matiere),
    enonce: "",
    solution: "",
    indices: [],
    points_cles: [],
    publie: false,
    traduction: textesVides(),
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <h1 className="text-2xl font-bold">{t(vide.type === "sujet" ? "nouveauSujet" : "nouveau")}</h1>
      <EditeurExercice initial={vide} chapitres={(chapitres ?? []) as Chapitre[]} />
    </div>
  );
}
