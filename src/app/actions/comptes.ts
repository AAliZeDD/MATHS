"use server";

import { revalidatePath } from "next/cache";
import { getProfilCourant } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export type EtatCompte = {
  erreur: "nonAutorise" | "champs" | "motDePasseCourt" | "emailPris" | "inconnue" | null;
  succes: boolean;
};

// Toujours vérifier côté serveur que la personne connectée est admin
// AVANT d'utiliser la clé secrète.
async function exigerAdmin() {
  const profil = await getProfilCourant();
  return profil?.role === "admin";
}

// Crée un compte élève
export async function creerEleve(_prev: EtatCompte, formData: FormData): Promise<EtatCompte> {
  if (!(await exigerAdmin())) return { erreur: "nonAutorise", succes: false };

  const nom = String(formData.get("nom") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!nom || !email) return { erreur: "champs", succes: false };
  if (password.length < 8) return { erreur: "motDePasseCourt", succes: false };

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { nom },
  });
  if (error || !data.user) {
    return { erreur: error?.code === "email_exists" ? "emailPris" : "inconnue", succes: false };
  }

  revalidatePath("/admin/comptes");
  return { erreur: null, succes: true };
}

// Change le mot de passe d'un élève (jamais celui d'un admin ici)
export async function changerMotDePasse(_prev: EtatCompte, formData: FormData): Promise<EtatCompte> {
  if (!(await exigerAdmin())) return { erreur: "nonAutorise", succes: false };

  const id = String(formData.get("id") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!id) return { erreur: "champs", succes: false };
  if (password.length < 8) return { erreur: "motDePasseCourt", succes: false };

  const admin = createAdminClient();
  const { data: cible } = await admin.from("profils").select("role").eq("id", id).single();
  if (cible?.role !== "eleve") return { erreur: "nonAutorise", succes: false };

  const { error } = await admin.auth.admin.updateUserById(id, { password });
  if (error) return { erreur: "inconnue", succes: false };
  return { erreur: null, succes: true };
}
