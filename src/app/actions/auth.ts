"use server";

import { redirect } from "next/navigation";
import { appliquerPreferences } from "@/lib/preferences";
import { createClient } from "@/lib/supabase/server";

export type EtatConnexion = { erreur: "identifiants" | "inconnue" | null; email: string };

// Connexion par email + mot de passe
export async function connexion(_prev: EtatConnexion, formData: FormData): Promise<EtatConnexion> {
  const email = String(formData.get("email") ?? "").trim();
  const suite = String(formData.get("suite") ?? "");
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    const identifiants = error?.code === "invalid_credentials" || error?.status === 400;
    return { erreur: identifiants ? "identifiants" : "inconnue", email };
  }

  // Langue et thème enregistrés dans le profil
  const { data: profil } = await supabase
    .from("profils")
    .select("langue_preferee, theme_prefere")
    .eq("id", data.user.id)
    .single();
  if (profil) await appliquerPreferences(profil);

  // Seulement un chemin interne ("/..." mais pas "//...") pour éviter toute redirection externe
  redirect(/^\/(?![\/\\])/.test(suite) ? suite : "/");
}

export async function deconnexion() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}
