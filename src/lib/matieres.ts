import type { Locale } from "@/i18n/config";
import type { Chapitre } from "@/lib/types";

/**
 * Matières de 2AS sciences expérimentales, de la plus importante (coefficient) à la moins importante.
 * La base garde seulement le code (chapitres.matiere, exercices.matiere) : pour changer un nom ou un
 * coefficient, ou ajouter une matière, il suffit de modifier cette liste.
 *   court  : nom court, pour la barre du haut
 *   alias  : autres noms acceptés par l'import rapide
 *   calcul : proposer « erreur de calcul » dans le bilan
 *   langue : nom de la langue des textes écrits de gauche à droite, si ce n'est pas le français
 */
export const MATIERES = [
  {
    code: "sciences",
    coefficient: 6,
    fr: "Sciences naturelles",
    ar: "علوم الطبيعة والحياة",
    court: { fr: "Sciences", ar: "العلوم" }, alias: ["svt", "sciences de la nature et de la vie", "العلوم الطبيعية"],
    calcul: true,
  },
  {
    code: "maths",
    coefficient: 5,
    fr: "Maths",
    ar: "الرياضيات",
    court: { fr: "Maths", ar: "الرياضيات" }, alias: ["mathematiques", "math", "رياضيات"],
    calcul: true,
  },
  {
    code: "physique",
    coefficient: 5,
    fr: "Physique",
    ar: "العلوم الفيزيائية",
    court: { fr: "Physique", ar: "الفيزياء" }, alias: ["physique-chimie", "sciences physiques", "chimie", "الفيزياء"],
    calcul: true,
  },
  { code: "arabe", coefficient: 2, fr: "Arabe", ar: "اللغة العربية", court: { fr: "Arabe", ar: "العربية" }, alias: ["العربية"] },
  { code: "francais", coefficient: 2, fr: "Français", ar: "اللغة الفرنسية", court: { fr: "Français", ar: "الفرنسية" }, alias: ["الفرنسية"] },
  {
    code: "anglais",
    coefficient: 2,
    fr: "Anglais",
    ar: "اللغة الإنجليزية",
    court: { fr: "Anglais", ar: "الإنجليزية" }, alias: ["english", "الإنجليزية"],
    langue: "English",
  },
  { code: "histoire", coefficient: 2, fr: "Histoire", ar: "التاريخ", court: { fr: "Histoire", ar: "التاريخ" }, alias: ["تاريخ"] },
  { code: "geographie", coefficient: 2, fr: "Géographie", ar: "الجغرافيا", court: { fr: "Géo", ar: "الجغرافيا" }, alias: ["geo", "جغرافيا"] },
  { code: "islamique", coefficient: 2, fr: "Sciences islamiques", ar: "العلوم الإسلامية", court: { fr: "Islamique", ar: "الإسلامية" }, alias: [] },
  {
    code: "tamazight",
    coefficient: 2,
    fr: "Tamazight",
    ar: "اللغة الأمازيغية",
    court: { fr: "Tamazight", ar: "الأمازيغية" }, alias: ["tamazigheth", "الأمازيغية"],
    langue: "Tamazight",
  },
  { code: "sport", coefficient: 1, fr: "Sport", ar: "التربية البدنية", court: { fr: "Sport", ar: "الرياضة" }, alias: ["eps", "الرياضة"] },
  { code: "art", coefficient: 1, fr: "Éducation artistique", ar: "التربية الفنية", court: { fr: "Art", ar: "الفنية" }, alias: ["dessin"] },
] as const satisfies readonly {
  code: string;
  coefficient: number;
  fr: string;
  ar: string;
  court: { fr: string; ar: string };
  alias: readonly string[];
  calcul?: boolean;
  langue?: string;
}[];

export type CodeMatiere = (typeof MATIERES)[number]["code"];
export type Matiere = {
  code: CodeMatiere;
  coefficient: number;
  fr: string;
  ar: string;
  court: { fr: string; ar: string };
  alias: readonly string[];
  calcul?: boolean;
  langue?: string;
};

export const MATIERE_PAR_DEFAUT: CodeMatiere = "maths";

const parCode = new Map<string, Matiere>(MATIERES.map((m) => [m.code, m]));
const rangs = new Map<string, number>(MATIERES.map((m, i) => [m.code, i]));

export const estMatiere = (x: unknown): x is CodeMatiere => typeof x === "string" && parCode.has(x);

// Matière d'une ligne lue en base. Tant que la migration 6 n'est pas appliquée, la colonne manque : tout est en maths.
export const matiereDe = (ligne?: { matiere?: string | null } | null): CodeMatiere =>
  estMatiere(ligne?.matiere) ? ligne.matiere : MATIERE_PAR_DEFAUT;

export const infosMatiere = (code: CodeMatiere): Matiere => parCode.get(code)!;
export const nomMatiere = (code: CodeMatiere, langue: Locale) => infosMatiere(code)[langue];

// Nom affiché pour la langue d'un exercice (un texte d'anglais est enregistré comme « fr » : gauche à droite)
export const nomLangue = (langue: Locale, matiere: CodeMatiere) =>
  langue === "ar" ? "العربية" : (infosMatiere(matiere).langue ?? "Français");

// Range des lignes par matière, sans changer leur ordre à l'intérieur d'une matière
export const trierParMatiere = <T extends { matiere?: string | null }>(lignes: T[]): T[] =>
  [...lignes].sort((a, b) => rangs.get(matiereDe(a))! - rangs.get(matiereDe(b))!);

export const sansAccents = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// Comparaison de noms : sans accents, majuscules ni espaces en trop
export const cleNom = (nom: string) => sansAccents(nom).replace(/\s+/g, " ").trim();

const parNom = new Map<string, CodeMatiere>(
  MATIERES.flatMap((m) => [m.code, m.fr, m.ar, ...m.alias].map((nom) => [cleNom(nom), m.code] as const)),
);

// Retrouve une matière d'après son code ou son nom, en français ou en arabe
export const lireMatiere = (nom: string): CodeMatiere | null => parNom.get(cleNom(nom)) ?? null;

// Langue proposée pour un nouveau texte : celle dans laquelle la matière est enseignée
export const langueParDefaut = (code: CodeMatiere): Locale =>
  ["francais", "anglais", "tamazight"].includes(code) ? "fr" : "ar";

type Avancement = { total: number; reussis: number };
export type ResumeMatiere = {
  code: CodeMatiere;
  lecons: number;
  exercices: Avancement;
  sujets: Avancement;
  chapitres: ({ id: string | null; nom: string | null } & Avancement)[]; // exercices seulement, sans les sujets
};

// Contenu et avancement par matière. chapitres : déjà triés ; id null : exercices sans chapitre.
export function resumerMatieres(
  lignes: { chapitre_id: string | null; matiere?: string | null; type?: string | null; statut: string }[],
  chapitres: Chapitre[],
  lecons: { matiere: string }[],
): ResumeMatiere[] {
  const compter = (liste: typeof lignes): Avancement => ({
    total: liste.length,
    reussis: liste.filter((e) => e.statut === "reussi").length,
  });
  return MATIERES.map(({ code }) => {
    const siens = lignes.filter((e) => matiereDe(e) === code);
    const exercices = siens.filter((e) => e.type !== "sujet");
    const sansChapitre = exercices.filter((e) => !e.chapitre_id);
    return {
      code,
      lecons: lecons.filter((l) => matiereDe(l) === code).length,
      exercices: compter(exercices),
      sujets: compter(siens.filter((e) => e.type === "sujet")),
      chapitres: [
        ...chapitres
          .filter((c) => matiereDe(c) === code)
          .map((c) => ({ id: c.id, nom: c.nom, ...compter(exercices.filter((e) => e.chapitre_id === c.id)) })),
        ...(sansChapitre.length > 0 ? [{ id: null, nom: null, ...compter(sansChapitre) }] : []),
      ],
    };
  });
}
