const TAILLE = 1000; // Supabase renvoie au plus 1000 lignes par requête

// Lit toutes les lignes d'une requête, page par page. La requête doit avoir un ordre stable.
export async function toutLire<T>(
  page: (de: number, a: number) => PromiseLike<{ data: unknown; error: unknown }>,
): Promise<T[]> {
  const lignes: T[] = [];
  for (let de = 0; ; de += TAILLE) {
    const { data, error } = await page(de, de + TAILLE - 1);
    if (error) throw error;
    const recu = (data ?? []) as T[];
    lignes.push(...recu);
    if (recu.length < TAILLE) return lignes;
  }
}
