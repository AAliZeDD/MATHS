import type { AutoEvaluation } from "@/lib/types";

/**
 * Répétition espacée, calculée à partir des tentatives (rien à stocker en base) :
 *   - raté       -> à refaire 2 jours après
 *   - à moitié   -> à refaire 4 jours après
 *   - réussi après un échec -> une vérification 7 jours après, puis c'est acquis
 *   - réussi du premier coup -> ne revient pas
 */
export const DELAIS = { rate: 2, moitie: 4, verification: 7 } as const;
export type Motif = keyof typeof DELAIS;

export type Essai = {
  exercice_id: string;
  numero: number;
  created_at: string;
  envoyee_at: string | null;
  auto_evaluation: AutoEvaluation | null;
};

export type Revision = { le: string; motif: Motif; due: boolean }; // le : jour AAAA-MM-JJ (heure algérienne)

const formatJour = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Algiers",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const jourDe = (date: Date | string) => formatJour.format(new Date(date));

export function ajouterJours(jour: string, n: number) {
  const d = new Date(`${jour}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Prochaine révision d'UN exercice, d'après toutes ses tentatives (null : rien à réviser, ou essai en cours)
export function prochaineRevision(essais: Essai[], aujourdHui = jourDe(new Date())): Revision | null {
  const tries = [...essais].sort((a, b) => b.numero - a.numero);
  const dernier = tries[0];
  if (!dernier?.auto_evaluation) return null;

  let motif: Motif;
  if (dernier.auto_evaluation !== "reussi") motif = dernier.auto_evaluation;
  else if (tries[1]?.auto_evaluation && tries[1].auto_evaluation !== "reussi") motif = "verification";
  else return null;

  const le = ajouterJours(jourDe(dernier.envoyee_at ?? dernier.created_at), DELAIS[motif]);
  return { le, motif, due: le <= aujourdHui };
}

export function parExercice<T extends { exercice_id: string }>(essais: T[]): Map<string, T[]> {
  const groupes = new Map<string, T[]>();
  for (const e of essais) {
    const liste = groupes.get(e.exercice_id);
    if (liste) liste.push(e);
    else groupes.set(e.exercice_id, [e]);
  }
  return groupes;
}
