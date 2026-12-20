import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Profil = {
  id: string;
  role: "admin" | "eleve";
  nom: string;
  langue_preferee: "fr" | "ar";
  theme_prefere: "clair" | "sombre" | "systeme";
};

// Profil de la personne connectée (null si personne). Mis en cache le temps d'une requête.
export const getProfilCourant = cache(async (): Promise<Profil | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return null;

  const { data } = await supabase
    .from("profils")
    .select("id, role, nom, langue_preferee, theme_prefere")
    .eq("id", userId)
    .single();
  return (data as Profil | null) ?? null;
});
