import type { Locale } from "@/i18n/config";
import { autreLangue } from "@/lib/bilingue";
import {
  cleNom,
  lireMatiere,
  MATIERE_PAR_DEFAUT,
  matiereDe,
  MATIERES,
  sansAccents,
  type CodeMatiere,
} from "@/lib/matieres";
import type { TextesExercice } from "@/lib/types";

/**
 * Lit un ou plusieurs exercices collés d'un bloc. Chaque partie commence par une balise en début de ligne :
 *   @exercice  @titre  @matiere  @chapitre  @difficulte  @langue  @enonce  @solution  @indice  @point
 * Un sujet d'examen commence par @sujet au lieu de @exercice, une leçon par @lecon (avec @contenu).
 * La version dans l'autre langue ajoute :fr ou :ar (ex. @enonce:fr). @indice et @point se répètent.
 * Voir MODELE_IMPORT pour un exemple complet.
 */
export type ErreurImport = {
  code:
    | "vide"
    | "pasDansLecon"
    | "texteAvantBalise"
    | "baliseInconnue"
    | "baliseEnDouble"
    | "langue"
    | "matiere"
    | "difficulte"
    | "titre"
    | "enonce"
    | "nombreIndices"
    | "nombrePoints";
  ligne: number;
  detail: string;
};

// Balise qui ouvre chaque élément. Une leçon met son texte dans @contenu (rangé ici dans enonce).
const DEBUTS = { exercice: "exercice", sujet: "sujet", lecon: "lecon" } as const;
export type TypeImporte = keyof typeof DEBUTS;
const estDebut = (nom: string): nom is TypeImporte => nom in DEBUTS;

export type ExerciceImporte = {
  type: TypeImporte;
  matiere: CodeMatiere | null; // null : non précisée dans le texte
  chapitre: string;
  difficulte: number;
  langue: Locale;
  original: TextesExercice;
  traduction: TextesExercice | null;
};

export type ResultatImport = { exercices: ExerciceImporte[]; erreurs: ErreurImport[] };

type Groupe = { type: TypeImporte; blocs: Bloc[] };
type Bloc = { nom: string; langue: Locale | null; ligne: number; texte: string };

const INVISIBLES = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;
const ARABE = /[\u0600-\u06FF]/;
const SYNONYMES: Record<string, string> = {
  exercice: "exercice",
  sujet: "sujet",
  lecon: "lecon",
  contenu: "enonce",
  titre: "titre",
  matiere: "matiere",
  chapitre: "chapitre",
  difficulte: "difficulte",
  langue: "langue",
  enonce: "enonce",
  solution: "solution",
  indice: "indice",
  point: "point",
  "point-cle": "point",
};
const TEXTES = ["titre", "enonce", "solution", "indice", "point"];

export const textesVides = (): TextesExercice => ({ titre: "", enonce: "", solution: "", indices: [], points_cles: [] });

function decouper(texte: string, erreurs: ErreurImport[]): Groupe[] {
  const groupes: Groupe[] = [];
  let bloc: Bloc | null = null;

  texte
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .forEach((brute, i) => {
      const ligne = i + 1;
      const nue = brute.replace(INVISIBLES, "").trim();
      // Les ``` d'un bloc de code copié avec le texte ne font pas partie de l'exercice
      if (/^```\w*$/.test(nue)) return;

      const m = nue.match(/^@([\p{L}\p{M}-]+)(?:\s*:\s*(fr|ar)(?=\s|$))?\s*:?\s*(.*)$/iu);
      if (!m) {
        if (bloc) bloc.texte += `\n${brute}`;
        else if (nue) {
          erreurs.push({ code: "texteAvantBalise", ligne, detail: nue.slice(0, 40) });
          bloc = { nom: "ignore", langue: null, ligne, texte: "" };
        }
        return;
      }
      const nom = SYNONYMES[sansAccents(m[1])];
      if (!nom) {
        erreurs.push({ code: "baliseInconnue", ligne, detail: `@${m[1]}` });
        bloc = { nom: "ignore", langue: null, ligne, texte: "" };
        return;
      }
      if (estDebut(nom)) {
        groupes.push({ type: nom, blocs: [] });
        bloc = null;
        return;
      }
      if (groupes.length === 0) groupes.push({ type: "exercice", blocs: [] });
      const suffixe = (m[2]?.toLowerCase() as Locale | undefined) ?? null;
      // « @langue: ar » : ici ar est la valeur, pas un suffixe
      bloc =
        nom === "langue" && suffixe
          ? { nom, langue: null, ligne, texte: suffixe }
          : { nom, langue: suffixe, ligne, texte: m[3] };
      groupes[groupes.length - 1].blocs.push(bloc);
    });

  for (const g of groupes) for (const b of g.blocs) b.texte = b.texte.trim();
  return groupes.filter((g) => g.blocs.length > 0);
}

function lireGroupe({ type, blocs }: Groupe, partiel: boolean, erreurs: ErreurImport[]): ExerciceImporte {
  const debut = blocs[0].ligne;
  const valeur = (nom: string) => blocs.find((b) => b.nom === nom);

  // Langue d'origine : @langue, sinon devinée d'après les textes sans :fr / :ar
  const blocLangue = valeur("langue");
  const sansSuffixe = blocs.filter((b) => TEXTES.includes(b.nom) && !b.langue);
  let langue: Locale;
  if (blocLangue) {
    const lue = sansAccents(blocLangue.texte);
    if (/^(ar|arabe|العربية)$/.test(lue)) langue = "ar";
    else {
      langue = "fr";
      // Tout ce qui s'écrit de gauche à droite est rangé avec le français
      if (!/^(fr|francais|en|anglais|english|tamazight)$/.test(lue)) erreurs.push({ code: "langue", ligne: blocLangue.ligne, detail: blocLangue.texte });
    }
  } else if (sansSuffixe.length > 0) langue = sansSuffixe.some((b) => ARABE.test(b.texte)) ? "ar" : "fr";
  else langue = blocs.find((b) => b.langue)?.langue ?? "fr";

  const blocMatiere = valeur("matiere");
  const matiere = blocMatiere?.texte ? lireMatiere(blocMatiere.texte) : null;
  if (blocMatiere?.texte && !matiere)
    erreurs.push({ code: "matiere", ligne: blocMatiere.ligne, detail: blocMatiere.texte });

  const blocDifficulte = valeur("difficulte");
  let difficulte = 2;
  if (blocDifficulte) {
    const m = blocDifficulte.texte.match(/^([1-5])(?:\s*\/\s*5)?$/);
    if (m) difficulte = Number(m[1]);
    else erreurs.push({ code: "difficulte", ligne: blocDifficulte.ligne, detail: blocDifficulte.texte });
  }

  const versions: Record<Locale, TextesExercice> = { fr: textesVides(), ar: textesVides() };
  const vus = new Set<string>();
  for (const b of blocs) {
    const cle = TEXTES.includes(b.nom) ? `${b.nom}:${b.langue ?? langue}` : b.nom;
    const liste = b.nom === "indice" || b.nom === "point";
    if (!liste && vus.has(cle)) erreurs.push({ code: "baliseEnDouble", ligne: b.ligne, detail: `@${cle}` });
    vus.add(cle);
    const v = versions[b.langue ?? langue];
    if (b.nom === "titre") v.titre = b.texte.replace(/\s+/g, " ");
    else if (b.nom === "enonce") v.enonce = b.texte;
    else if (b.nom === "solution") v.solution = b.texte;
    else if (b.nom === "indice" && b.texte) v.indices.push(b.texte);
    else if (b.nom === "point" && b.texte) v.points_cles.push(b.texte);
  }

  const original = versions[langue];
  const autre = versions[autreLangue(langue)];
  const traduit = Boolean(
    autre.titre || autre.enonce || autre.solution || autre.indices.length || autre.points_cles.length,
  );

  if (type === "lecon")
    for (const b of blocs)
      if (["solution", "indice", "point", "difficulte"].includes(b.nom))
        erreurs.push({ code: "pasDansLecon", ligne: b.ligne, detail: `@${b.nom}` });

  if (!partiel) {
    const detail = original.titre;
    if (!original.titre) erreurs.push({ code: "titre", ligne: debut, detail });
    if (!original.enonce || (traduit && !autre.enonce)) erreurs.push({ code: "enonce", ligne: debut, detail });
    // Un indice traduit va avec l'indice d'origine de même rang : il en faut autant (ou aucun)
    if (autre.indices.length && autre.indices.length !== original.indices.length)
      erreurs.push({ code: "nombreIndices", ligne: debut, detail });
    if (autre.points_cles.length && autre.points_cles.length !== original.points_cles.length)
      erreurs.push({ code: "nombrePoints", ligne: debut, detail });
  }

  return {
    type,
    matiere,
    chapitre: valeur("chapitre")?.texte.replace(/\s+/g, " ") ?? "",
    difficulte,
    langue,
    original,
    traduction: traduit ? autre : null,
  };
}

// partiel : accepte un texte incomplet (ex. seulement une traduction à ajouter à un exercice existant)
export function lireImport(texte: string, partiel = false): ResultatImport {
  const erreurs: ErreurImport[] = [];
  const groupes = decouper(texte, erreurs);
  if (groupes.length === 0 && erreurs.length === 0) erreurs.push({ code: "vide", ligne: 1, detail: "" });
  const exercices = groupes.map((g) => lireGroupe(g, partiel, erreurs));
  return { exercices, erreurs: erreurs.sort((a, b) => a.ligne - b.ligne) };
}

// Où ranger un exercice importé. Sans @matiere : celle du chapitre qui porte ce nom, sinon les maths.
export function rangerImport<T extends { nom: string; matiere?: string | null }>(
  ex: Pick<ExerciceImporte, "matiere" | "chapitre">,
  chapitres: T[],
): { matiere: CodeMatiere; chapitre: T | null } {
  const memeNom = ex.chapitre ? chapitres.filter((c) => cleNom(c.nom) === cleNom(ex.chapitre)) : [];
  const voulue = ex.matiere ?? MATIERE_PAR_DEFAUT;
  const chapitre =
    memeNom.find((c) => matiereDe(c) === voulue) ?? (!ex.matiere && memeNom.length === 1 ? memeNom[0] : null);
  return { matiere: chapitre ? matiereDe(chapitre) : voulue, chapitre };
}

export const MODELE_IMPORT = String.raw`@exercice
@titre دراسة إشارة ثلاثي حدود
@matiere maths
@chapitre الدوال كثيرة الحدود
@difficulte 2
@langue ar

@enonce
لتكن الدالة $f$ المعرفة على $\mathbb{R}$ بـ: $f(x) = x^2 - 5x + 6$.

1. حل المعادلة $f(x) = 0$.
2. ادرس إشارة $f(x)$.

@solution
1. المميز: $\Delta = 25 - 24 = 1$، إذن $x_1 = 2$ و $x_2 = 3$.
2. $f(x) \leq 0$ على المجال $[2 ; 3]$ و $f(x) > 0$ خارجه.

@indice
احسب المميز $\Delta = b^2 - 4ac$.

@point
إشارة ثلاثي الحدود هي إشارة $a$ خارج الجذرين.

@titre:fr Signe d'un trinôme

@enonce:fr
Soit $f$ la fonction définie sur $\mathbb{R}$ par $f(x) = x^2 - 5x + 6$.

1. Résoudre l'équation $f(x) = 0$.
2. Étudier le signe de $f(x)$.

@solution:fr
1. Discriminant : $\Delta = 25 - 24 = 1$, donc $x_1 = 2$ et $x_2 = 3$.
2. $f(x) \leq 0$ sur $[2 ; 3]$ et $f(x) > 0$ ailleurs.

@indice:fr
Calcule le discriminant $\Delta = b^2 - 4ac$.

@point:fr
Un trinôme est du signe de $a$ à l'extérieur de ses racines.
`;

// Consigne à donner à Claude avec un énoncé, pour obtenir un texte prêt à coller
export const CONSIGNE_IMPORT = `Mets l'exercice que je te donne au format ci-dessous, en arabe et en français (pour un exercice de langue, garde seulement la langue étudiée), avec la solution détaillée, des indices progressifs et les points à retenir (niveau 2AS, Algérie).
Règles : réponds avec un seul bloc de code ; garde exactement les balises @ en début de ligne ; formules en LaTeX entre $...$ (ou $$...$$ seules sur leur ligne) ; autant d'indices et de points dans les deux langues ; difficulté de 1 à 5 ; @matiere est l'un de ces codes : ${MATIERES.map((m) => m.code).join(", ")} ; écris \\$ pour le symbole dollar ; formules de chimie avec $\\ce{...}$ ; pour plusieurs exercices, recommence à @exercice.
Sujet d'examen : commence par @sujet au lieu de @exercice, le reste est identique (tout le sujet dans @enonce, avec le barème, et tout le corrigé dans @solution).
Leçon : commence par @lecon, puis @titre, @matiere, @chapitre, @langue et @contenu (et @titre:fr, @contenu:fr pour la traduction), sans @difficulte, @solution, @indice ni @point ; utilise des titres ##, des listes, des tableaux et des exemples.

Exemple :

${MODELE_IMPORT}`;
