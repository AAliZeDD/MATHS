"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getProfilCourant } from "@/lib/auth";
import { ecrireExercice, matieresDisponibles, type ErreurExercice } from "@/lib/exercices";
import { lireImport, rangerImport, textesVides } from "@/lib/importExercice";
import { MATIERE_PAR_DEFAUT } from "@/lib/matieres";
import { createClient } from "@/lib/supabase/server";
import type { Chapitre, ExerciceEdition } from "@/lib/types";

export type EtatEnregistrement = { erreur: "nonAutorise" | ErreurExercice | null; id?: string; ok?: boolean };

function rafraichir() {
  revalidatePath("/admin", "layout");
  revalidatePath("/exercices", "layout");
  revalidatePath("/");
}

// Crée ou met à jour un exercice depuis l'éditeur
export async function enregistrerExercice(donnees: ExerciceEdition): Promise<EtatEnregistrement> {
  if ((await getProfilCourant())?.role !== "admin") return { erreur: "nonAutorise" };
  const resultat = await ecrireExercice(await createClient(), donnees);
  rafraichir();
  return resultat.erreur ? resultat : { ...resultat, ok: true };
}

export type LigneImport = { titre: string; id?: string; erreur?: ErreurExercice };
export type EtatImport = { erreur: "nonAutorise" | "format" | "base" | null; lignes: LigneImport[] };

// Import rapide : crée tous les exercices du texte collé (et les chapitres qui manquent)
export async function importerExercices(texte: string, publie: boolean): Promise<EtatImport> {
  if ((await getProfilCourant())?.role !== "admin") return { erreur: "nonAutorise", lignes: [] };
  const { exercices, erreurs } = lireImport(String(texte ?? ""));
  if (erreurs.length > 0) return { erreur: "format", lignes: [] };

  const supabase = await createClient();
  const [{ data, error }, avecMatieres] = await Promise.all([
    supabase.from("chapitres").select("*"),
    matieresDisponibles(supabase),
  ]);
  if (error || avecMatieres === null) return { erreur: "base", lignes: [] };
  const chapitres = data as Chapitre[];

  const lignes: LigneImport[] = [];
  for (const ex of exercices) {
    const titre = ex.original.titre;
    const range = rangerImport(ex, chapitres);
    const { matiere } = range;
    // Avant de créer un chapitre : sans la migration 6, seules les maths peuvent être enregistrées
    if (!avecMatieres && matiere !== MATIERE_PAR_DEFAUT) {
      lignes.push({ titre, erreur: "migration" });
      continue;
    }
    let chapitre_id: string | null = null;
    if (ex.chapitre) {
      let chapitre = range.chapitre;
      if (!chapitre) {
        const ordre = Math.max(0, ...chapitres.map((c) => c.ordre)) + 1;
        const { data: cree } = await supabase
          .from("chapitres")
          .insert({ nom: ex.chapitre, ordre, ...(avecMatieres && { matiere }) })
          .select("*")
          .single();
        if (!cree) {
          lignes.push({ titre, erreur: "base" });
          continue;
        }
        chapitre = cree as Chapitre;
        chapitres.push(chapitre);
      }
      chapitre_id = chapitre.id;
    }

    const { id, erreur } = await ecrireExercice(supabase, {
      ...ex.original,
      matiere,
      chapitre_id,
      difficulte: ex.difficulte,
      langue: ex.langue,
      publie: Boolean(publie),
      traduction: ex.traduction ?? textesVides(),
    });
    if (erreur) {
      // Pas d'exercice à moitié importé : on retire ce qui vient d'être créé
      if (id) await supabase.from("exercices").delete().eq("id", id);
      lignes.push({ titre, erreur });
    } else lignes.push({ titre, id });
  }

  rafraichir();
  return { erreur: null, lignes };
}

// Supprime un exercice (et, en cascade, sa solution, ses indices, ses points clés et ses tentatives)
export async function supprimerExercice(formData: FormData) {
  if ((await getProfilCourant())?.role !== "admin") return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("exercices").delete().eq("id", id);
  rafraichir();
  redirect("/admin/exercices");
}
