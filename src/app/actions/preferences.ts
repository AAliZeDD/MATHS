"use server";

import { createClient } from "@/lib/supabase/server";

// Enregistre le thème choisi dans le profil (le cookie est déjà posé côté navigateur).
export async function enregistrerTheme(theme: "light" | "dark") {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return;
  await supabase
    .from("profils")
    .update({ theme_prefere: theme === "dark" ? "sombre" : "clair" })
    .eq("id", userId);
}
