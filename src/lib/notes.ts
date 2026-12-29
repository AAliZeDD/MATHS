import { MATIERES, type CodeMatiere } from "@/lib/matieres";

/**
 * Moyenne d'une matière au lycée en Algérie :
 *   (évaluation continue + devoir + composition × 2) / 4
 *   (évaluation continue + devoir + oral ou TP + composition × 2) / 5   (langues, matières avec TP)
 * Deux devoirs comptent pour un seul : leur moyenne.
 * Pour changer la formule, il suffit de modifier POIDS. Une note absente ne compte pas : la moyenne se
 * calcule sur ce qui est entré, et reste « provisoire » tant qu'il manque la composition, le devoir ou
 * l'évaluation continue.
 */
export const TYPES_NOTE = ["continue", "devoir1", "devoir2", "pratique", "composition"] as const;
export type TypeNote = (typeof TYPES_NOTE)[number];
export const POIDS = { continue: 1, devoir: 1, pratique: 1, composition: 2 } as const;

export type Note = { trimestre: number; matiere: string; type: TypeNote; valeur: number };
export type NotesMatiere = Partial<Record<TypeNote, number>>;
export type Moyenne = { valeur: number; provisoire: boolean };

export function moyenneMatiere(notes: NotesMatiere): Moyenne | null {
  const devoirs = [notes.devoir1, notes.devoir2].filter((n) => n !== undefined);
  const devoir = devoirs.length > 0 ? devoirs.reduce((a, b) => a + b, 0) / devoirs.length : undefined;
  let somme = 0;
  let poids = 0;
  for (const [note, p] of [
    [notes.continue, POIDS.continue],
    [devoir, POIDS.devoir],
    [notes.pratique, POIDS.pratique],
    [notes.composition, POIDS.composition],
  ] as const) {
    if (note === undefined) continue;
    somme += note * p;
    poids += p;
  }
  if (poids === 0) return null;
  return {
    valeur: somme / poids,
    provisoire: notes.continue === undefined || devoir === undefined || notes.composition === undefined,
  };
}

export type BilanNotes = {
  matieres: { code: CodeMatiere; coefficient: number; notes: NotesMatiere; moyenne: Moyenne | null }[];
  generale: Moyenne | null; // provisoire aussi tant qu'une matière n'a aucune note
  aRenforcer: CodeMatiere[]; // là où il y a le plus de points à gagner : coefficient × (20 − moyenne)
};

const SEUIL_RENFORCER = 14; // au-dessus, la matière n'est pas à renforcer
const MAX_RENFORCER = 3;

// Bilan d'UN trimestre
export function bilanNotes(notes: Omit<Note, "trimestre">[]): BilanNotes {
  const par = new Map<string, NotesMatiere>();
  for (const n of notes) par.set(n.matiere, { ...par.get(n.matiere), [n.type]: Number(n.valeur) });
  const matieres = MATIERES.map(({ code, coefficient }) => {
    const siennes = par.get(code) ?? {};
    return { code, coefficient, notes: siennes, moyenne: moyenneMatiere(siennes) };
  });
  const notees = matieres.flatMap((m) => (m.moyenne ? [{ ...m, moyenne: m.moyenne }] : []));
  const coefs = notees.reduce((n, m) => n + m.coefficient, 0);
  return {
    matieres,
    generale:
      notees.length > 0
        ? {
            valeur: notees.reduce((n, m) => n + m.moyenne.valeur * m.coefficient, 0) / coefs,
            provisoire: notees.length < matieres.length || notees.some((m) => m.moyenne.provisoire),
          }
        : null,
    aRenforcer: notees
      .filter((m) => m.moyenne.valeur < SEUIL_RENFORCER)
      .sort((a, b) => b.coefficient * (20 - b.moyenne.valeur) - a.coefficient * (20 - a.moyenne.valeur))
      .slice(0, MAX_RENFORCER)
      .map((m) => m.code),
  };
}

// « 12,5 » ou « 12.5 » -> 12.5 ; vide -> null ; undefined si ce n'est pas une note sur 20
export function lireNote(saisie: string): number | null | undefined {
  const texte = saisie.trim().replace(",", ".");
  if (!texte) return null;
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(texte)) return undefined;
  const n = Number(texte);
  return n <= 20 ? n : undefined;
}
