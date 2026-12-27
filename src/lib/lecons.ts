import "server-only";
import { isLocale } from "@/i18n/config";
import type { ErreurExercice } from "@/lib/exercices";
import { matiereDe, trierParMatiere } from "@/lib/matieres";
import type { createClient } from "@/lib/supabase/server";
import { toutLire } from "@/lib/toutLire";
import type { Chapitre, LeconEdition } from "@/lib/types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type LigneLecon = {
  id: string;
  titre: string;
  titre_trad: string | null;
  contenu: string;
  contenu_trad: string | null;
  langue: "fr" | "ar";
  matiere: string;
  chapitre_id: string | null;
  publie: boolean;
  created_at: string;
  chapitres: Chapitre | null;
};
export type ApercuLecon = Omit<LigneLecon, "contenu" | "contenu_trad">;

// La table n'existe pas encore (migration 7 pas appliquée)
const tableAbsente = (code?: string) => code === "PGRST205" || code === "42P01";

export async function leconsDisponibles(supabase: Supabase): Promise<boolean | null> {
  const { error } = await supabase.from("lecons").select("id").limit(1);
  if (!error) return true;
  return tableAbsente(error.code) ? false : null;
}

// Toutes les leçons visibles, sans leur texte, rangées par matière puis par chapitre. null : migration 7 absente.
export async function listerLecons(supabase: Supabase): Promise<ApercuLecon[] | null> {
  try {
    const lecons = await toutLire<ApercuLecon>((de, a) =>
      supabase
        .from("lecons")
        .select("id, titre, titre_trad, langue, matiere, chapitre_id, publie, created_at, chapitres(*)")
        .order("created_at")
        .order("id")
        .range(de, a),
    );
    const rang = (l: ApercuLecon) => l.chapitres?.ordre ?? Infinity;
    // La matière du chapitre passe avant celle de la leçon, comme pour les exercices
    return trierParMatiere(
      lecons
        .map((l) => ({ ...l, matiere: matiereDe(l.chapitres ?? l) }))
        .sort((a, b) => (rang(a) === rang(b) ? 0 : rang(a) - rang(b))),
    );
  } catch (e) {
    if (tableAbsente((e as { code?: string }).code)) return null;
    throw e;
  }
}

const texte = (x: unknown) => String(x ?? "").trim();

// Crée ou met à jour une leçon
export async function ecrireLecon(
  supabase: Supabase,
  donnees: LeconEdition,
): Promise<{ erreur: ErreurExercice | null; id?: string }> {
  const titre = texte(donnees.titre);
  if (!titre) return { erreur: "titre" };
  const ligne = {
    titre,
    contenu: String(donnees.contenu ?? ""),
    titre_trad: texte(donnees.traduction?.titre) || null,
    contenu_trad: texte(donnees.traduction?.contenu) || null,
    langue: isLocale(donnees.langue) ? donnees.langue : "fr",
    matiere: matiereDe(donnees),
    chapitre_id: donnees.chapitre_id || null,
    publie: Boolean(donnees.publie),
  };
  const requete = donnees.id
    ? supabase.from("lecons").update(ligne).eq("id", donnees.id)
    : supabase.from("lecons").insert(ligne);
  const { data, error } = await requete.select("id").single();
  if (error || !data) return { erreur: tableAbsente(error?.code) ? "migration" : "base" };
  return { erreur: null, id: data.id as string };
}
