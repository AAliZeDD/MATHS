import type { LigneExercice } from "@/lib/bilingue";
import { matiereDe, type CodeMatiere } from "@/lib/matieres";
import { jourDe, parExercice, prochaineRevision, type Essai } from "@/lib/revision";
import { typeDe } from "@/lib/rubriques";
import type { AutoEvaluation, TypeErreur } from "@/lib/types";

export type EssaiStat = Essai & { id: string; mon_erreur: string | null; type_erreur?: TypeErreur | null };
export type ExerciceStat = LigneExercice & {
  id: string;
  publie: boolean;
  chapitre_id: string | null;
  chapitre_nom: string | null;
  matiere?: string | null;
  type?: string | null;
};

export const SUJETS = "sujets";
type Resultats = { total: number } & Record<AutoEvaluation, number>;
export type StatChapitre = { id: string | null; nom: string | null } & Resultats;
export type StatMatiere = { code: CodeMatiere } & Resultats;

// Toutes les statistiques d'UN élève, pour une matière ou pour toutes (matiere = null).
// exercices : déjà triés dans l'ordre des matières et des chapitres.
export function calculerStats(
  tousExercices: ExerciceStat[],
  tousEssais: EssaiStat[],
  matiere: CodeMatiere | null = null,
  maintenant = new Date(),
) {
  const exercices = matiere ? tousExercices.filter((e) => matiereDe(e) === matiere) : tousExercices;
  const ids = new Set(exercices.map((e) => e.id));
  const essais = tousEssais.filter((e) => ids.has(e.exercice_id));
  const essaisPar = parExercice(essais);
  const exercicePar = new Map(exercices.map((e) => [e.id, e]));
  const publies = exercices.filter((e) => e.publie);

  const chapitres = new Map<string | null, StatChapitre>();
  const matieres = new Map<CodeMatiere, StatMatiere>();
  const bloquants: { exercice: ExerciceStat; echecs: number }[] = [];
  let faits = 0;
  let premierCoup = 0;
  let aReviser = 0;

  for (const exercice of publies) {
    // Les sujets d'examen ont leur propre barre, à côté des chapitres
    const id = typeDe(exercice) === "sujet" ? SUJETS : exercice.chapitre_id;
    let chapitre = chapitres.get(id);
    if (!chapitre) {
      chapitre = { id, nom: exercice.chapitre_nom, total: 0, reussi: 0, moitie: 0, rate: 0 };
      chapitres.set(id, chapitre);
    }
    chapitre.total++;
    const code = matiereDe(exercice);
    let parMatiere = matieres.get(code);
    if (!parMatiere) {
      parMatiere = { code, total: 0, reussi: 0, moitie: 0, rate: 0 };
      matieres.set(code, parMatiere);
    }
    parMatiere.total++;

    const liste = essaisPar.get(exercice.id) ?? [];
    if (prochaineRevision(liste, jourDe(maintenant))?.due) aReviser++;
    // Essais terminés, du plus ancien au plus récent (un essai en cours ne change pas le résultat)
    const termines = liste.filter((e) => e.auto_evaluation).sort((a, b) => a.numero - b.numero);
    if (termines.length === 0) continue;
    faits++;
    if (termines[0].auto_evaluation === "reussi") premierCoup++;
    const resultat = termines[termines.length - 1].auto_evaluation!;
    chapitre[resultat]++;
    parMatiere[resultat]++;
    const echecs = termines.filter((e) => e.auto_evaluation !== "reussi").length;
    if (echecs > 0) bloquants.push({ exercice, echecs });
  }

  // Types d'erreur : nombre, et chapitre où ils reviennent le plus
  const types = new Map<TypeErreur, { nombre: number; parChapitre: Map<string, number> }>();
  for (const essai of essais) {
    if (!essai.type_erreur) continue;
    const type = types.get(essai.type_erreur) ?? { nombre: 0, parChapitre: new Map<string, number>() };
    type.nombre++;
    const nom = exercicePar.get(essai.exercice_id)?.chapitre_nom;
    if (nom) type.parChapitre.set(nom, (type.parChapitre.get(nom) ?? 0) + 1);
    types.set(essai.type_erreur, type);
  }

  const ilYA30Jours = maintenant.getTime() - 30 * 24 * 3600 * 1000;
  return {
    total: publies.length,
    reussis: [...chapitres.values()].reduce((n, c) => n + c.reussi, 0),
    faits,
    premierCoup,
    aReviser,
    essais30Jours: essais.filter(
      (e) => e.auto_evaluation && new Date(e.envoyee_at ?? e.created_at).getTime() >= ilYA30Jours,
    ).length,
    chapitres: [...chapitres.values()],
    matieres: [...matieres.values()],
    typesErreur: [...types.entries()]
      .map(([type, { nombre, parChapitre }]) => ({
        type,
        nombre,
        chapitre: [...parChapitre.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      }))
      .sort((a, b) => b.nombre - a.nombre),
    bloquants: bloquants.sort((a, b) => b.echecs - a.echecs).slice(0, 5),
    dernieresErreurs: essais
      .filter((e) => e.mon_erreur?.trim() && exercicePar.has(e.exercice_id))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 10)
      .map((essai) => ({ essai, exercice: exercicePar.get(essai.exercice_id)! })),
  };
}
