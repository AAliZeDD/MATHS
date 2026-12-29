import "server-only";
import type { LigneExercice } from "@/lib/bilingue";
import type { Statut } from "@/components/BadgeStatut";
import { ajouterJours, anneeScolaire, aujourdHui, debutSemaine } from "@/lib/calendrier";
import { listerLecons, type ApercuLecon } from "@/lib/lecons";
import { matiereDe } from "@/lib/matieres";
import type { Note } from "@/lib/notes";
import { jourDe } from "@/lib/revision";
import type { createClient } from "@/lib/supabase/server";
import { toutLire } from "@/lib/toutLire";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export const TYPES_OBJECTIF = ["exercice", "lecon", "sujet", "autre"] as const;
export type TypeObjectif = (typeof TYPES_OBJECTIF)[number];
export type Objectif = {
  id: string;
  semaine: string;
  matiere: string;
  type: TypeObjectif;
  nombre: number;
  faits: number;
  detail: string | null;
};

export const TYPES_EXAMEN = ["composition", "devoir"] as const;
export type TypeExamen = (typeof TYPES_EXAMEN)[number];
export type Examen = { id: string; matiere: string; type: TypeExamen; jour: string; chapitres: string[] };

export type LigneStatut = LigneExercice & {
  id: string;
  chapitre_id: string | null;
  chapitre_nom: string | null;
  matiere?: string | null;
  type?: string | null;
  publie: boolean;
  statut: Statut;
};

// Table, colonne ou fonction absente : la migration 8 n'est pas appliquée
export const migrationAbsente = (code?: string) =>
  ["PGRST205", "42P01", "42703", "PGRST204", "PGRST202"].includes(code ?? "");

// null : migration 8 pas appliquée. Une autre erreur remonte, pour ne pas afficher « rien » à tort.
async function lire<T>(requete: PromiseLike<{ data: unknown; error: { code?: string } | null }>): Promise<T[] | null> {
  const { data, error } = await requete;
  if (!error) return (data ?? []) as T[];
  if (migrationAbsente(error.code)) return null;
  throw error;
}

// Notes de l'année scolaire en cours
export const lireNotes = (supabase: Supabase, eleveId: string) =>
  lire<Note>(
    supabase
      .from("notes")
      .select("trimestre, matiere, type, valeur")
      .eq("eleve_id", eleveId)
      .eq("annee", anneeScolaire(aujourdHui())),
  );

export const lireObjectifs = (supabase: Supabase, eleveId: string, de: string, a = de) =>
  lire<Objectif>(
    supabase
      .from("objectifs")
      .select("id, semaine, matiere, type, nombre, faits, detail")
      .eq("eleve_id", eleveId)
      .gte("semaine", de)
      .lte("semaine", a)
      .order("semaine")
      .order("created_at")
      .order("id"),
  );

const SEMAINES_RETARD = 2; // au-delà, un objectif non fait n'est plus rappelé

// Objectifs de la semaine en cours, et ceux des semaines passées qui ne sont pas finis
export async function planningEnCours(supabase: Supabase, eleveId: string) {
  const semaine = debutSemaine(aujourdHui());
  const tous = await lireObjectifs(supabase, eleveId, ajouterJours(semaine, -7 * SEMAINES_RETARD), semaine);
  return (
    tous && {
      semaine: tous.filter((o) => o.semaine === semaine),
      retard: tous.filter((o) => o.semaine < semaine && o.faits < o.nombre),
    }
  );
}

// Examens à venir, le plus proche d'abord
export const lireExamens = (supabase: Supabase, eleveId: string) =>
  lire<Examen>(
    supabase
      .from("examens")
      .select("id, matiere, type, jour, chapitres")
      .eq("eleve_id", eleveId)
      .gte("jour", aujourdHui())
      .order("jour")
      .order("created_at"),
  );

export const lireExercicesStatut = (supabase: Supabase) =>
  toutLire<LigneStatut>((de, a) =>
    supabase
      .from("exercices_avec_statut")
      .select("*")
      .order("chapitre_ordre", { ascending: true, nullsFirst: false })
      .order("created_at")
      .order("id")
      .range(de, a),
  );

const URGENCE: Record<Statut, number> = { a_refaire: 0, en_cours: 1, nouveau: 2, reussi: 3 };
const MAX_EXERCICES = 5;
const MAX_LECONS = 3;

export type ExamenPrepare = Examen & {
  lecons: ApercuLecon[];
  exercices: LigneStatut[]; // d'abord ce qui a été raté, puis ce qui n'a jamais été essayé
  reste: number; // exercices pas encore réussis au programme
  total: number;
};

// Quoi réviser avant un examen : leçons et exercices publiés, dans les chapitres au programme
export function preparerExamen(examen: Examen, exercices: LigneStatut[], lecons: ApercuLecon[]): ExamenPrepare {
  const auProgramme = (x: { chapitre_id: string | null; matiere?: string | null; publie: boolean }) =>
    x.publie &&
    matiereDe(x) === examen.matiere &&
    (examen.chapitres.length === 0 || (x.chapitre_id !== null && examen.chapitres.includes(x.chapitre_id)));
  const siens = exercices.filter(auProgramme);
  const aFaire = siens.filter((e) => e.statut !== "reussi").sort((a, b) => URGENCE[a.statut] - URGENCE[b.statut]);
  return {
    ...examen,
    lecons: lecons.filter(auProgramme).slice(0, MAX_LECONS),
    exercices: aFaire.slice(0, MAX_EXERCICES),
    reste: aFaire.length,
    total: siens.length,
  };
}

export async function examensPrepares(supabase: Supabase, eleveId: string): Promise<ExamenPrepare[] | null> {
  const examens = await lireExamens(supabase, eleveId);
  if (!examens || examens.length === 0) return examens as [] | null;
  const [exercices, lecons] = await Promise.all([lireExercicesStatut(supabase), listerLecons(supabase)]);
  return examens.map((e) => preparerExamen(e, exercices, lecons ?? []));
}

export type Eleve = { id: string; nom: string };
// Élèves, et celui choisi avec ?eleve= (le premier par défaut)
export async function choisirEleve(supabase: Supabase, choix: unknown): Promise<{ eleves: Eleve[]; eleve?: Eleve }> {
  const { data, error } = await supabase.from("profils").select("id, nom").eq("role", "eleve").order("created_at");
  if (error) throw error;
  const eleves = data as Eleve[];
  return { eleves, eleve: eleves.find((e) => e.id === choix) ?? eleves[0] };
}

export type CommentaireNouveau = {
  id: string;
  contenu: string;
  created_at: string;
  tentatives: { exercice_id: string; numero: number; exercices: LigneExercice | null } | null;
};
// Commentaires que l'élève connecté n'a pas encore marqués comme lus
export const lireCommentairesNouveaux = (supabase: Supabase) =>
  lire<CommentaireNouveau>(
    supabase
      .from("commentaires")
      .select("id, contenu, created_at, tentatives(exercice_id, numero, exercices(*))")
      .is("lu_at", null)
      .order("created_at"),
  );

const SEMAINES_AFFICHEES = 5;
export type EssaiDate = { created_at: string; envoyee_at: string | null };

// Exercices travaillés (commencés ou envoyés) chaque jour, sur les 5 dernières semaines
export function activite(essais: EssaiDate[], jour = aujourdHui()): { jour: string; essais: number }[] {
  const par = new Map<string, number>();
  for (const e of essais)
    for (const j of joursDe(e)) par.set(j, (par.get(j) ?? 0) + 1);
  const debut = ajouterJours(debutSemaine(jour), -7 * (SEMAINES_AFFICHEES - 1));
  return Array.from({ length: 7 * SEMAINES_AFFICHEES }, (_, i) => {
    const j = ajouterJours(debut, i);
    return { jour: j, essais: par.get(j) ?? 0 };
  });
}
// Les jours où un essai a été travaillé (un seul si commencé et envoyé le même jour)
export const joursDe = (e: EssaiDate) => new Set([e.created_at, e.envoyee_at].flatMap((d) => (d ? [jourDe(d)] : [])));
