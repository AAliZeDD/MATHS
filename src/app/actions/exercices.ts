"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isLocale } from "@/i18n/config";
import { getProfilCourant } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ExerciceEdition } from "@/lib/types";

export type EtatEnregistrement = { erreur: "nonAutorise" | "titre" | "base" | null; id?: string; ok?: boolean };

const nettoyer = (liste: unknown): string[] =>
  Array.isArray(liste) ? liste.map((x) => String(x ?? "").trim()).filter(Boolean) : [];

// Crée ou met à jour un exercice avec sa solution, ses indices et ses points clés.
export async function enregistrerExercice(donnees: ExerciceEdition): Promise<EtatEnregistrement> {
  if ((await getProfilCourant())?.role !== "admin") return { erreur: "nonAutorise" };

  const titre = String(donnees.titre ?? "").trim();
  if (!titre) return { erreur: "titre" };

  const ligne = {
    titre,
    chapitre_id: donnees.chapitre_id || null,
    difficulte: Math.min(5, Math.max(1, Math.round(Number(donnees.difficulte) || 1))),
    langue: isLocale(donnees.langue) ? donnees.langue : "fr",
    enonce: String(donnees.enonce ?? ""),
    publie: Boolean(donnees.publie),
  };

  const supabase = await createClient();

  // 1. L'exercice
  let id = donnees.id;
  if (id) {
    const { error } = await supabase.from("exercices").update(ligne).eq("id", id);
    if (error) return { erreur: "base" };
  } else {
    const { data, error } = await supabase.from("exercices").insert(ligne).select("id").single();
    if (error || !data) return { erreur: "base" };
    id = data.id as string;
  }

  // 2. La solution (1 ligne par exercice)
  const { error: errSol } = await supabase
    .from("solutions")
    .upsert({ exercice_id: id, contenu: String(donnees.solution ?? "") });
  if (errSol) return { erreur: "base", id };

  // 3. Indices et points clés : on remplace toute la liste
  const indices = nettoyer(donnees.indices);
  const points = nettoyer(donnees.points_cles);
  const [d1, d2] = await Promise.all([
    supabase.from("indices").delete().eq("exercice_id", id),
    supabase.from("points_cles").delete().eq("exercice_id", id),
  ]);
  if (d1.error || d2.error) return { erreur: "base", id };
  const [i1, i2] = await Promise.all([
    indices.length
      ? supabase.from("indices").insert(indices.map((contenu, k) => ({ exercice_id: id, ordre: k + 1, contenu })))
      : Promise.resolve({ error: null }),
    points.length
      ? supabase.from("points_cles").insert(points.map((contenu, k) => ({ exercice_id: id, ordre: k + 1, contenu })))
      : Promise.resolve({ error: null }),
  ]);
  if (i1.error || i2.error) return { erreur: "base", id };

  revalidatePath("/admin/exercices");
  revalidatePath("/");
  return { erreur: null, id, ok: true };
}

// Supprime un exercice (et, en cascade, sa solution, ses indices, ses points clés et ses tentatives)
export async function supprimerExercice(formData: FormData) {
  if ((await getProfilCourant())?.role !== "admin") return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("exercices").delete().eq("id", id);
  revalidatePath("/admin/exercices");
  redirect("/admin/exercices");
}
