import "server-only";
import type { PhotoAffichee } from "@/components/PhotosBrouillon";
import { createClient } from "@/lib/supabase/server";

// Photos d'une ou plusieurs tentatives, avec une URL signée valable 1 heure (bucket privé)
export async function photosDesTentatives(tentativeIds: string[]): Promise<Map<string, PhotoAffichee[]>> {
  const resultat = new Map<string, PhotoAffichee[]>();
  if (tentativeIds.length === 0) return resultat;

  const supabase = await createClient();
  const { data: lignes } = await supabase
    .from("photos_brouillon")
    .select("id, tentative_id, storage_path, created_at")
    .in("tentative_id", tentativeIds)
    .order("created_at");
  if (!lignes?.length) return resultat;

  const { data: signees } = await supabase.storage
    .from("brouillons")
    .createSignedUrls(
      lignes.map((l) => l.storage_path),
      3600,
    );
  const urls = new Map(signees?.map((s) => [s.path, s.signedUrl]) ?? []);

  for (const l of lignes) {
    const liste = resultat.get(l.tentative_id) ?? [];
    liste.push({ id: l.id, storage_path: l.storage_path, url: urls.get(l.storage_path) ?? null });
    resultat.set(l.tentative_id, liste);
  }
  return resultat;
}
