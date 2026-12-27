"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getProfilCourant } from "@/lib/auth";
import { ecrireExercice, matieresDisponibles, sujetsDisponibles, type ErreurExercice } from "@/lib/exercices";
import { lireImport, rangerImport, textesVides, type TypeImporte } from "@/lib/importExercice";
import { ecrireLecon } from "@/lib/lecons";
import { MATIERE_PAR_DEFAUT } from "@/lib/matieres";
import { createClient } from "@/lib/supabase/server";
import type { Chapitre, ExerciceEdition } from "@/lib/types";

export type EtatEnregistrement = { erreur: "nonAutorise" | ErreurExercice | null; id?: string; ok?: boolean };

function rafraichir() {
  revalidatePath("/admin", "layout");
  for (const page of ["/exercices", "/sujets", "/lecons"]) revalidatePath(page, "layout");
  revalidatePath("/");
}

// Crée ou met à jour un exercice depuis l'éditeur
export async function enregistrerExercice(donnees: ExerciceEdition): Promise<EtatEnregistrement> {
  if ((await getProfilCourant())?.role !== "admin") return { erreur: "nonAutorise" };
  const resultat = await ecrireExercice(await createClient(), donnees);
  rafraichir();
  return resultat.erreur ? resultat : { ...resultat, ok: true };
}

export type LigneImport = { type: TypeImporte; titre: string; id?: string; erreur?: ErreurExercice };
export type EtatImport = { erreur: "nonAutorise" | "format" | "base" | null; lignes: LigneImport[] };

// Import rapide : crée tous les exercices, sujets et leçons du texte collé (et les chapitres qui manquent)
export async function importerExercices(texte: string, publie: boolean): Promise<EtatImport> {
  if ((await getProfilCourant())?.role !== "admin") return { erreur: "nonAutorise", lignes: [] };
  const { exercices, erreurs } = lireImport(String(texte ?? ""));
  if (erreurs.length > 0) return { erreur: "format", lignes: [] };

  const supabase = await createClient();
  const [{ data, error }, avecMatieres, avecRubriques] = await Promise.all([
    supabase.from("chapitres").select("*"),
    matieresDisponibles(supabase),
    sujetsDisponibles(supabase),
  ]);
  if (error || avecMatieres === null || avecRubriques === null) return { erreur: "base", lignes: [] };
  const chapitres = data as Chapitre[];

  const lignes: LigneImport[] = [];
  for (const ex of exercices) {
    const { type } = ex;
    const titre = ex.original.titre;
    const range = rangerImport(ex, chapitres);
    const { matiere } = range;
    // Avant de créer un chapitre : sans la migration 6, seules les maths peuvent être enregistrées
    // et sans la migration 7, il n'y a ni sujets ni leçons
    if ((!avecMatieres && matiere !== MATIERE_PAR_DEFAUT) || (type !== "exercice" && !avecRubriques)) {
      lignes.push({ type, titre, erreur: "migration" });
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
          lignes.push({ type, titre, erreur: "base" });
          continue;
        }
        chapitre = cree as Chapitre;
        chapitres.push(chapitre);
      }
      chapitre_id = chapitre.id;
    }

    if (type === "lecon") {
      const { original, traduction } = ex;
      const resultat = await ecrireLecon(supabase, {
        titre,
        contenu: original.enonce,
        matiere,
        chapitre_id,
        langue: ex.langue,
        publie: Boolean(publie),
        traduction: { titre: traduction?.titre ?? "", contenu: traduction?.enonce ?? "" },
      });
      lignes.push({ type, titre, id: resultat.id, erreur: resultat.erreur ?? undefined });
      continue;
    }

    const { id, erreur } = await ecrireExercice(supabase, {
      ...ex.original,
      type,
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
      lignes.push({ type, titre, erreur });
    } else lignes.push({ type, titre, id });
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
  redirect(formData.get("type") === "sujet" ? "/admin/sujets" : "/admin/exercices");
}
