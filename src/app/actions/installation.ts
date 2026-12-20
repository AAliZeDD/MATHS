"use server";

import { redirect } from "next/navigation";
import { adminExiste, createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type EtatInstallation = {
  erreur: "dejaFaite" | "motDePasseCourt" | "champs" | "emailPris" | "cleManquante" | "inconnue" | null;
};

// Crée le tout premier compte, avec le rôle admin. Refusé dès qu'un admin existe.
export async function creerAdmin(_prev: EtatInstallation, formData: FormData): Promise<EtatInstallation> {
  const nom = String(formData.get("nom") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!nom || !email) return { erreur: "champs" };
  if (password.length < 8) return { erreur: "motDePasseCourt" };

  let admin;
  try {
    admin = createAdminClient();
    if (await adminExiste()) return { erreur: "dejaFaite" };
  } catch {
    return { erreur: "cleManquante" };
  }

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { nom },
  });
  if (error || !data.user) {
    return { erreur: error?.code === "email_exists" ? "emailPris" : "inconnue" };
  }

  // Le profil "eleve" est créé par le trigger : on le passe admin.
  // L'index unique de la migration 4 refuse un 2e admin (si deux personnes essaient en même temps).
  const { error: erreurRole } = await admin
    .from("profils")
    .update({ role: "admin", nom })
    .eq("id", data.user.id);
  if (erreurRole) {
    await admin.auth.admin.deleteUser(data.user.id);
    return { erreur: "dejaFaite" };
  }

  // Connexion directe avec le compte créé
  const supabase = await createClient();
  await supabase.auth.signInWithPassword({ email, password });
  redirect("/");
}
