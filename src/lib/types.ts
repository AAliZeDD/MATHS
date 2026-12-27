import type { Locale } from "@/i18n/config";
import type { CodeMatiere } from "@/lib/matieres";

// matiere : absente tant que la migration 6 n'est pas appliquée (voir matiereDe)
export type Chapitre = { id: string; nom: string; ordre: number; matiere?: string | null };

// Textes d'un exercice dans UNE langue
export type TextesExercice = {
  titre: string;
  enonce: string;
  solution: string;
  indices: string[];
  points_cles: string[];
};

// Données d'un exercice telles que l'admin les édite
export type ExerciceEdition = TextesExercice & {
  id?: string;
  type: TypeExercice;
  matiere: CodeMatiere;
  chapitre_id: string | null;
  difficulte: number; // 1 à 5
  langue: Locale; // langue d'origine ; la traduction est dans l'autre langue
  publie: boolean;
  // Indices et points clés traduits : même nombre et même ordre que les originaux
  traduction: TextesExercice;
};

export type TypeExercice = "exercice" | "sujet"; // sujet : sujet d'examen

export type TextesLecon = { titre: string; contenu: string };
// Une leçon telle que l'admin l'édite (traduction : dans l'autre langue)
export type LeconEdition = TextesLecon & {
  id?: string;
  matiere: CodeMatiere;
  chapitre_id: string | null;
  langue: Locale;
  publie: boolean;
  traduction: TextesLecon;
};

export const TYPES_ERREUR = ["cours", "methode", "calcul", "enonce", "redaction"] as const;
export type TypeErreur = (typeof TYPES_ERREUR)[number];

export type AutoEvaluation = "reussi" | "moitie" | "rate";
