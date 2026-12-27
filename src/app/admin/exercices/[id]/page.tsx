import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { EnTete } from "@/components/EnTete";
import { matiereDe } from "@/lib/matieres";
import { typeDe } from "@/lib/rubriques";
import { createClient } from "@/lib/supabase/server";
import type { Chapitre, ExerciceEdition } from "@/lib/types";
import { EditeurExercice } from "../EditeurExercice";

export default async function PageModifierExercice({ params }: PageProps<"/admin/exercices/[id]">) {
  const { id } = await params;
  const t = await getTranslations("Editeur");
  const supabase = await createClient();

  const [{ data: ex }, { data: sol }, { data: indices }, { data: points }, { data: chapitres }] = await Promise.all([
    supabase.from("exercices").select("*").eq("id", id).maybeSingle(),
    supabase.from("solutions").select("*").eq("exercice_id", id).maybeSingle(),
    supabase.from("indices").select("*").eq("exercice_id", id).order("ordre"),
    supabase.from("points_cles").select("*").eq("exercice_id", id).order("ordre"),
    supabase.from("chapitres").select("*").order("ordre").order("nom"),
  ]);
  if (!ex) notFound();

  const chapitre = (chapitres as Chapitre[] | null)?.find((c) => c.id === ex.chapitre_id);
  const initial: ExerciceEdition = {
    id: ex.id,
    titre: ex.titre,
    type: typeDe(ex),
    matiere: matiereDe(chapitre ?? ex),
    chapitre_id: ex.chapitre_id,
    difficulte: ex.difficulte,
    langue: ex.langue,
    enonce: ex.enonce,
    publie: ex.publie,
    solution: sol?.contenu ?? "",
    indices: (indices ?? []).map((i) => i.contenu),
    points_cles: (points ?? []).map((p) => p.contenu),
    traduction: {
      titre: ex.titre_trad ?? "",
      enonce: ex.enonce_trad ?? "",
      solution: sol?.contenu_trad ?? "",
      indices: (indices ?? []).map((i) => i.contenu_trad ?? ""),
      points_cles: (points ?? []).map((p) => p.contenu_trad ?? ""),
    },
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete matiere={initial.matiere} />
      <h1 className="text-2xl font-bold">{t(initial.type === "sujet" ? "modifierSujet" : "modifier")}</h1>
      <EditeurExercice initial={initial} chapitres={(chapitres ?? []) as Chapitre[]} />
    </div>
  );
}
