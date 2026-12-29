import { ajouterJours, jourDe } from "@/lib/revision";

export { ajouterJours };

// Dates du calendrier scolaire, en jours AAAA-MM-JJ à l'heure algérienne
export const JOUR = /^\d{4}-\d{2}-\d{2}$/;
export const aujourdHui = () => jourDe(new Date());

const midi = (jour: string) => new Date(`${jour}T12:00:00Z`);
export const dateDe = midi; // pour l'affichage : midi, donc le même jour partout

export function estJour(x: unknown): x is string {
  if (typeof x !== "string" || !JOUR.test(x)) return false;
  const date = midi(x);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === x;
}

export const joursEntre = (de: string, a: string) => Math.round((midi(a).getTime() - midi(de).getTime()) / 86_400_000);

// La semaine commence le dimanche, comme à l'école en Algérie
export const debutSemaine = (jour: string) => ajouterJours(jour, -midi(jour).getUTCDay());

// Année scolaire : 2026 pour 2026-2027
export function anneeScolaire(jour: string): number {
  const [annee, mois] = jour.split("-").map(Number);
  return mois >= 8 ? annee : annee - 1;
}

export const TRIMESTRES = [1, 2, 3] as const;
export type Trimestre = (typeof TRIMESTRES)[number];
// Trimestre proposé à l'ouverture : on passe au suivant avec les vacances d'hiver, puis de printemps
export function trimestreDe(jour: string): Trimestre {
  const fin = jour.slice(5);
  if (fin >= "08-01" && fin < "12-17") return 1;
  return fin >= "12-17" || fin < "03-18" ? 2 : 3;
}
