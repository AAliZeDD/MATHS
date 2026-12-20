import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";

// Client Supabase pour les Server Components, Server Actions et Route Handlers.
// À créer à chaque requête (ne jamais le partager entre requêtes).
export async function createClient() {
  const { url, key } = supabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Appelé depuis un Server Component : impossible d'écrire les cookies ici.
          // Sans gravité, le proxy (src/proxy.ts) rafraîchit la session.
        }
      },
    },
  });
}
