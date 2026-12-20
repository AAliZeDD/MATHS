import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { EnTete } from "@/components/EnTete";
import { createClient } from "@/lib/supabase/server";
import type { Chapitre, ExerciceEdition } from "@/lib/types";
import { EditeurExercice } from "../EditeurExercice";

export default async function PageModifierExercice({ params }: PageProps<"/admin/exercices/[id]">) {
  const { id } = await params;
  const t = await getTranslations("Editeur");
  const supabase = await createClient();

  const [{ data: ex }, { data: sol }, { data: indices }, { data: points }, { data: chapitres }] = await Promise.all([
    supabase.from("exercices").select("id, titre, chapitre_id, difficulte, langue, enonce, publie").eq("id", id).maybeSingle(),
    supabase.from("solutions").select("contenu").eq("exercice_id", id).maybeSingle(),
    supabase.from("indices").select("contenu").eq("exercice_id", id).order("ordre"),
    supabase.from("points_cles").select("contenu").eq("exercice_id", id).order("ordre"),
    supabase.from("chapitres").select("id, nom, ordre").order("ordre").order("nom"),
  ]);
  if (!ex) notFound();

  const initial: ExerciceEdition = {
    ...ex,
    solution: sol?.contenu ?? "",
    indices: (indices ?? []).map((i) => i.contenu),
    points_cles: (points ?? []).map((p) => p.contenu),
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <h1 className="text-2xl font-bold">{t("modifier")}</h1>
      <EditeurExercice initial={initial} chapitres={(chapitres ?? []) as Chapitre[]} />
    </div>
  );
}
