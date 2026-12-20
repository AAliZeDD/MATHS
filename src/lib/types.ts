import type { Locale } from "@/i18n/config";

export type Chapitre = { id: string; nom: string; ordre: number };

// Données d'un exercice telles que l'admin les édite
export type ExerciceEdition = {
  id?: string;
  titre: string;
  chapitre_id: string | null;
  difficulte: number; // 1 à 5
  langue: Locale;
  enonce: string;
  solution: string;
  indices: string[];
  points_cles: string[];
  publie: boolean;
};
