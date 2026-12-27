"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { TYPES_ERREUR, type TypeErreur } from "@/lib/types";

// Toutes ces actions passent par le client Supabase de l'élève connecté :
// le RLS et les triggers SQL (migration 2) font respecter les règles
// (brouillon figé après l'envoi, correction verrouillée avant, etc.).

export type Resultat = { ok: boolean; erreur?: string };

function chemin(exerciceId: string) {
  revalidatePath(`/exercices/${exerciceId}`);
  revalidatePath(`/exercices/${exerciceId}/historique`);
  revalidatePath("/exercices");
  revalidatePath("/");
}

// Commencer (ou refaire) un exercice : nouvelle tentative vide
export async function commencer(exerciceId: string): Promise<Resultat> {
  const supabase = await createClient();
  const { error } = await supabase.from("tentatives").insert({ exercice_id: exerciceId });
  chemin(exerciceId);
  return error ? { ok: false, erreur: error.message } : { ok: true };
}

// Enregistrement automatique du texte du brouillon (avant l'envoi)
export async function enregistrerBrouillon(tentativeId: string, texte: string): Promise<Resultat> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("tentatives")
    .update({ brouillon_texte: texte })
    .eq("id", tentativeId)
    .is("envoyee_at", null);
  return error ? { ok: false, erreur: error.message } : { ok: true };
}

// Envoi du brouillon : déverrouille indices, solution et points clés
export async function envoyerBrouillon(
  exerciceId: string,
  tentativeId: string,
  texte: string,
): Promise<Resultat> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("tentatives")
    .update({ brouillon_texte: texte, envoyee_at: new Date().toISOString() })
    .eq("id", tentativeId);
  chemin(exerciceId);
  if (error) return { ok: false, erreur: error.message.includes("vide") ? "vide" : "base" };
  return { ok: true };
}

// L'élève ouvre la solution (l'heure est enregistrée par le serveur)
export async function marquerSolutionVue(exerciceId: string, tentativeId: string): Promise<Resultat> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("tentatives")
    .update({ solution_vue_at: new Date().toISOString() })
    .eq("id", tentativeId);
  chemin(exerciceId);
  return error ? { ok: false, erreur: error.message } : { ok: true };
}

// Bilan : auto-évaluation, « Mon erreur » et type d'erreur (null si réussi ou non choisi)
export async function enregistrerBilan(
  exerciceId: string,
  tentativeId: string,
  autoEvaluation: "reussi" | "moitie" | "rate",
  monErreur: string,
  typeErreur: TypeErreur | null,
): Promise<Resultat> {
  if (!["reussi", "moitie", "rate"].includes(autoEvaluation)) return { ok: false, erreur: "valeur" };
  if (typeErreur && !TYPES_ERREUR.includes(typeErreur)) return { ok: false, erreur: "valeur" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("tentatives")
    .update({
      auto_evaluation: autoEvaluation,
      mon_erreur: monErreur.trim() || null,
      // Envoyé seulement s'il est choisi : la colonne n'existe qu'après la migration 5
      ...(typeErreur ? { type_erreur: typeErreur } : {}),
    })
    .eq("id", tentativeId);
  chemin(exerciceId);
  return error ? { ok: false, erreur: error.message } : { ok: true };
}
