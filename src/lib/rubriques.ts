import type { TypeExercice } from "@/lib/types";

// Les trois rubriques de chaque matière. Chacune a sa page élève (/lecons) et sa page admin (/admin/lecons).
export const RUBRIQUES = ["lecons", "exercices", "sujets"] as const;
export type Rubrique = (typeof RUBRIQUES)[number];

export type Recherche = Record<string, string | string[] | undefined>;
export const lireParam = (recherche: Recherche, cle: string) => {
  const valeur = recherche[cle];
  return typeof valeur === "string" ? valeur : "";
};

// Un sujet d'examen est un exercice de type « sujet ». Sans la migration 7, la colonne manque : tout est exercice.
export const typeDe = (ligne: { type?: string | null }): TypeExercice => (ligne.type === "sujet" ? "sujet" : "exercice");
export const rubriqueDe = (type: TypeExercice): Rubrique => (type === "sujet" ? "sujets" : "exercices");
