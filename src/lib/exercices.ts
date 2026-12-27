import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { isLocale } from "@/i18n/config";
import { MATIERE_PAR_DEFAUT, matiereDe } from "@/lib/matieres";
import { typeDe } from "@/lib/rubriques";
import type { ExerciceEdition, TextesExercice } from "@/lib/types";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export type ErreurExercice = "titre" | "base" | "migration";

// Les colonnes de traduction existent-elles (migration 5 appliquée) ? null : la base ne répond pas.
export const traductionDisponible = (supabase: Supabase) => colonneExiste(supabase, "titre_trad");

// Les matières existent-elles en base (migration 6 appliquée) ? Sinon tout reste en maths.
export const matieresDisponibles = (supabase: Supabase) => colonneExiste(supabase, "matiere");

// Les sujets d'examen existent-ils en base (migration 7 appliquée) ?
export const sujetsDisponibles = (supabase: Supabase) => colonneExiste(supabase, "type");

async function colonneExiste(
  supabase: Supabase,
  colonne: "titre_trad" | "matiere" | "type",
): Promise<boolean | null> {
  const { error } = await supabase.from("exercices").select(colonne).limit(1);
  if (!error) return true;
  return error.code === "42703" || error.code === "PGRST204" ? false : null;
}

const texte = (x: unknown) => String(x ?? "").trim();

// Associe chaque élément à sa traduction (même rang) et retire les lignes vides
function paires(originaux: unknown, traductions: unknown) {
  const o = Array.isArray(originaux) ? originaux : [];
  const t = Array.isArray(traductions) ? traductions : [];
  return o.map((x, i) => ({ contenu: texte(x), contenu_trad: texte(t[i]) || null })).filter((p) => p.contenu);
}

function aUneTraduction(t: TextesExercice | undefined) {
  if (!t) return false;
  return [t.titre, t.enonce, t.solution, ...(t.indices ?? []), ...(t.points_cles ?? [])].some((x) => texte(x));
}

// Crée ou met à jour un exercice avec sa solution, ses indices, ses points clés et sa traduction.
export async function ecrireExercice(
  supabase: Supabase,
  donnees: ExerciceEdition,
): Promise<{ erreur: ErreurExercice | null; id?: string }> {
  const titre = texte(donnees.titre);
  if (!titre) return { erreur: "titre" };

  const matiere = matiereDe(donnees);
  const type = typeDe(donnees);
  const [bilingue, avecMatieres, avecSujets] = await Promise.all([
    traductionDisponible(supabase),
    matieresDisponibles(supabase),
    sujetsDisponibles(supabase),
  ]);
  if (bilingue === null || avecMatieres === null || avecSujets === null) return { erreur: "base" };
  if (!avecSujets && type === "sujet") return { erreur: "migration" };
  if (!avecMatieres && matiere !== MATIERE_PAR_DEFAUT) return { erreur: "migration" };
  if (!bilingue && aUneTraduction(donnees.traduction)) return { erreur: "migration" };
  const trad = donnees.traduction;
  // Ajoute les colonnes de traduction seulement si elles existent
  const avecTrad = <T extends object, U extends object>(ligne: T, colonnes: U) =>
    bilingue ? { ...ligne, ...colonnes } : ligne;

  const ligne = avecTrad(
    {
      titre,
      chapitre_id: donnees.chapitre_id || null,
      difficulte: Math.min(5, Math.max(1, Math.round(Number(donnees.difficulte) || 1))),
      langue: isLocale(donnees.langue) ? donnees.langue : "fr",
      enonce: String(donnees.enonce ?? ""),
      publie: Boolean(donnees.publie),
      ...(avecMatieres && { matiere }),
      ...(avecSujets && { type }),
    },
    { titre_trad: texte(trad?.titre) || null, enonce_trad: texte(trad?.enonce) || null },
  );

  // 1. L'exercice
  let id = donnees.id;
  if (id) {
    const { error } = await supabase.from("exercices").update(ligne).eq("id", id);
    if (error) return { erreur: "base" };
  } else {
    const { data, error } = await supabase.from("exercices").insert(ligne).select("id").single();
    if (error || !data) return { erreur: "base" };
    id = data.id as string;
  }

  // 2. La solution (1 ligne par exercice)
  const { error: errSol } = await supabase
    .from("solutions")
    .upsert(
      avecTrad(
        { exercice_id: id, contenu: String(donnees.solution ?? "") },
        { contenu_trad: texte(trad?.solution) || null },
      ),
    );
  if (errSol) return { erreur: "base", id };

  // 3. Indices et points clés : on remplace toute la liste
  for (const [table, lignes] of [
    ["indices", paires(donnees.indices, trad?.indices)],
    ["points_cles", paires(donnees.points_cles, trad?.points_cles)],
  ] as const) {
    const { error: errSuppression } = await supabase.from(table).delete().eq("exercice_id", id);
    if (errSuppression) return { erreur: "base", id };
    if (lignes.length === 0) continue;
    const { error } = await supabase
      .from(table)
      .insert(
        lignes.map(({ contenu, contenu_trad }, k) =>
          avecTrad({ exercice_id: id, ordre: k + 1, contenu }, { contenu_trad }),
        ),
      );
    if (error) return { erreur: "base", id };
  }

  return { erreur: null, id };
}
