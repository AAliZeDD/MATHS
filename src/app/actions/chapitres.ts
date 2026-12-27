"use server";

import { revalidatePath } from "next/cache";
import { getProfilCourant } from "@/lib/auth";
import { matieresDisponibles } from "@/lib/exercices";
import { MATIERE_PAR_DEFAUT, matiereDe } from "@/lib/matieres";
import { createClient } from "@/lib/supabase/server";

async function estAdmin() {
  return (await getProfilCourant())?.role === "admin";
}

export async function ajouterChapitre(formData: FormData) {
  if (!(await estAdmin())) return;
  const nom = String(formData.get("nom") ?? "").trim();
  if (!nom) return;
  const matiere = matiereDe({ matiere: String(formData.get("matiere") ?? "") });
  const supabase = await createClient();
  const avecMatieres = await matieresDisponibles(supabase);
  if (!avecMatieres && matiere !== MATIERE_PAR_DEFAUT) return; // la page affiche déjà quoi faire
  const { data } = await supabase.from("chapitres").select("ordre").order("ordre", { ascending: false }).limit(1);
  const ordre = (data?.[0]?.ordre ?? 0) + 1;
  await supabase.from("chapitres").insert({ nom, ordre, ...(avecMatieres && { matiere }) });
  revalidatePath("/admin", "layout");
}

export async function renommerChapitre(formData: FormData) {
  if (!(await estAdmin())) return;
  const id = String(formData.get("id") ?? "");
  const nom = String(formData.get("nom") ?? "").trim();
  if (!id || !nom) return;
  const supabase = await createClient();
  await supabase.from("chapitres").update({ nom }).eq("id", id);
  revalidatePath("/admin", "layout");
}

// Échange l'ordre d'un chapitre avec son voisin (haut ou bas) dans la même matière
export async function deplacerChapitre(formData: FormData) {
  if (!(await estAdmin())) return;
  const id = String(formData.get("id") ?? "");
  const sens = formData.get("sens") === "haut" ? -1 : 1;
  const supabase = await createClient();
  const { data: tous } = await supabase.from("chapitres").select("*").order("ordre").order("nom");
  const chapitre = tous?.find((c) => c.id === id);
  if (!tous || !chapitre) return;
  const liste = tous.filter((c) => matiereDe(c) === matiereDe(chapitre));
  const i = liste.findIndex((c) => c.id === id);
  const j = i + sens;
  if (i < 0 || j < 0 || j >= liste.length) return;
  // Renumérote proprement 1..n avec l'échange
  [liste[i], liste[j]] = [liste[j], liste[i]];
  await Promise.all(liste.map((c, k) => supabase.from("chapitres").update({ ordre: k + 1 }).eq("id", c.id)));
  revalidatePath("/admin", "layout");
}

// Supprime un chapitre : ses exercices restent, sans chapitre
export async function supprimerChapitre(formData: FormData) {
  if (!(await estAdmin())) return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("chapitres").delete().eq("id", id);
  revalidatePath("/admin", "layout");
}
