import type { Locale } from "@/i18n/config";

// Un texte d'exercice disponible en français, en arabe, ou les deux
export type TexteBilingue = Partial<Record<Locale, string>>;

export const autreLangue = (langue: Locale): Locale => (langue === "ar" ? "fr" : "ar");

// original : dans la langue de l'exercice ; traduction : dans l'autre langue (absente si non traduit)
export function bilingue(langue: Locale, original: string, traduction?: string | null): TexteBilingue {
  const texte: TexteBilingue = { [langue]: original };
  if (traduction?.trim()) texte[autreLangue(langue)] = traduction;
  return texte;
}

// Le texte dans la langue voulue, sinon dans l'autre (avec la langue réellement utilisée)
export function enLangue(texte: TexteBilingue, voulue: Locale): { langue: Locale; texte: string } {
  const autre = autreLangue(voulue);
  if (texte[voulue]?.trim() || !texte[autre]) return { langue: voulue, texte: texte[voulue] ?? "" };
  return { langue: autre, texte: texte[autre] };
}

// Ligne « exercices » lue avec select("*") : les colonnes _trad manquent tant que la migration 5 n'est pas appliquée
export type LigneExercice = {
  titre: string;
  langue: Locale;
  titre_trad?: string | null;
  enonce_trad?: string | null;
};

export const titreBilingue = (ex: LigneExercice) => bilingue(ex.langue, ex.titre, ex.titre_trad);
