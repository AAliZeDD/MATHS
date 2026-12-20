import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

// Client Supabase pour les composants exécutés dans le navigateur ("use client").
export function createClient() {
  const { url, key } = supabaseEnv();
  return createBrowserClient(url, key);
}
