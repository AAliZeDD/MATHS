"use server";

import { revalidatePath } from "next/cache";
import { getProfilCourant } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

// Commentaire de l'admin sur une tentative (visible par l'élève dans son historique)
export async function ajouterCommentaire(formData: FormData) {
  if ((await getProfilCourant())?.role !== "admin") return;
  const tentativeId = String(formData.get("tentative_id") ?? "");
  const contenu = String(formData.get("contenu") ?? "").trim();
  if (!tentativeId || !contenu) return;
  const supabase = await createClient();
  await supabase.from("commentaires").insert({ tentative_id: tentativeId, contenu });
  revalidatePath(`/admin/tentatives/${tentativeId}`);
}

export async function supprimerCommentaire(formData: FormData) {
  if ((await getProfilCourant())?.role !== "admin") return;
  const id = String(formData.get("id") ?? "");
  const tentativeId = String(formData.get("tentative_id") ?? "");
  if (!id) return;
  const supabase = await createClient();
  await supabase.from("commentaires").delete().eq("id", id);
  revalidatePath(`/admin/tentatives/${tentativeId}`);
}
