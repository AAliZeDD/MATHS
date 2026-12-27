"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getProfilCourant } from "@/lib/auth";
import { ecrireExercice, type ErreurExercice } from "@/lib/exercices";
import { cleChapitre, lireImport, textesVides } from "@/lib/importExercice";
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
  const { data, error } = await supabase.from("chapitres").select("id, nom, ordre");
  if (error) return { erreur: "base", lignes: [] };
  const chapitres = data as Chapitre[];

  const lignes: LigneImport[] = [];
  for (const ex of exercices) {
    const titre = ex.original.titre;
    let chapitre_id: string | null = null;
    if (ex.chapitre) {
      let chapitre = chapitres.find((c) => cleChapitre(c.nom) === cleChapitre(ex.chapitre));
      if (!chapitre) {
        const ordre = Math.max(0, ...chapitres.map((c) => c.ordre)) + 1;
        const { data: cree } = await supabase
          .from("chapitres")
          .insert({ nom: ex.chapitre, ordre })
          .select("id, nom, ordre")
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
