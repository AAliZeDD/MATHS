"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { EtatEnregistrement } from "@/app/actions/exercices";
import { getProfilCourant } from "@/lib/auth";
import { ecrireLecon } from "@/lib/lecons";
import { createClient } from "@/lib/supabase/server";
import type { LeconEdition } from "@/lib/types";

function rafraichir() {
  revalidatePath("/admin", "layout");
  revalidatePath("/lecons", "layout");
}

export async function enregistrerLecon(donnees: LeconEdition): Promise<EtatEnregistrement> {
  if ((await getProfilCourant())?.role !== "admin") return { erreur: "nonAutorise" };
  const resultat = await ecrireLecon(await createClient(), donnees);
  rafraichir();
  return resultat.erreur ? resultat : { ...resultat, ok: true };
}

export async function supprimerLecon(formData: FormData) {
  if ((await getProfilCourant())?.role !== "admin") return;
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await (await createClient()).from("lecons").delete().eq("id", id);
  rafraichir();
  redirect("/admin/lecons");
}
