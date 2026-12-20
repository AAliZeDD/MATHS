import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnv } from "./env";

// Client Supabase avec la clé secrète : contourne le RLS.
// À n'utiliser QUE côté serveur, et seulement après avoir vérifié que
// la personne connectée est admin (ou pour l'installation initiale).
export function createAdminClient() {
  const { url } = supabaseEnv();
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) {
    throw new Error("SUPABASE_SECRET_KEY manquante (Vercel > Settings > Environment Variables)");
  }
  return createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Existe-t-il déjà un compte admin ? (sert à ouvrir ou fermer /installation)
export async function adminExiste(): Promise<boolean> {
  const { count, error } = await createAdminClient()
    .from("profils")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin");
  if (error) throw error;
  return (count ?? 0) > 0;
}
