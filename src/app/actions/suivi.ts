"use server";

import { revalidatePath } from "next/cache";
import { getProfilCourant } from "@/lib/auth";
import { ajouterJours, anneeScolaire, aujourdHui, debutSemaine, estJour } from "@/lib/calendrier";
import { estMatiere } from "@/lib/matieres";
import { TYPES_NOTE, type TypeNote } from "@/lib/notes";
import { createClient } from "@/lib/supabase/server";
import { TYPES_EXAMEN, TYPES_OBJECTIF, type TypeExamen, type TypeObjectif } from "@/lib/suivi";

const rafraichir = () => revalidatePath("/", "layout");
const estAdmin = async () => (await getProfilCourant())?.role === "admin";
const champ = (f: FormData, cle: string) => String(f.get(cle) ?? "").trim();

export type EtatSuivi = { ok: boolean };
export type CaseNote = { matiere: string; type: TypeNote; valeur: number | null };

// Enregistre les cases modifiées du tableau de notes (valeur null : la note est effacée)
export async function enregistrerNotes(eleveId: string, trimestre: number, cases: CaseNote[]): Promise<EtatSuivi> {
  if (!(await estAdmin()) || ![1, 2, 3].includes(trimestre)) return { ok: false };
  const valides = cases.every(
    (c) =>
      estMatiere(c.matiere) &&
      TYPES_NOTE.includes(c.type) &&
      (c.valeur === null || (typeof c.valeur === "number" && c.valeur >= 0 && c.valeur <= 20)),
  );
  if (!valides) return { ok: false };
  const annee = anneeScolaire(aujourdHui());
  const supabase = await createClient();
  const cle = { eleve_id: eleveId, annee, trimestre };

  const ecrites = cases.filter((c) => c.valeur !== null).map(({ matiere, type, valeur }) => ({ ...cle, matiere, type, valeur }));
  const resultats = await Promise.all([
    ...(ecrites.length > 0
      ? [supabase.from("notes").upsert(ecrites, { onConflict: "eleve_id,annee,trimestre,matiere,type" })]
      : []),
    ...cases
      .filter((c) => c.valeur === null)
      .map((c) => supabase.from("notes").delete().match({ ...cle, matiere: c.matiere, type: c.type })),
  ]);
  rafraichir();
  return { ok: resultats.every((r) => !r.error) };
}

export async function ajouterObjectif(_: EtatSuivi | null, f: FormData): Promise<EtatSuivi> {
  const [semaine, matiere, type] = [champ(f, "semaine"), champ(f, "matiere"), champ(f, "type")];
  const nombre = Number(champ(f, "nombre"));
  if (
    !(await estAdmin()) ||
    !estJour(semaine) ||
    !estMatiere(matiere) ||
    !TYPES_OBJECTIF.includes(type as TypeObjectif) ||
    !Number.isInteger(nombre) ||
    nombre < 1 ||
    nombre > 20
  )
    return { ok: false };
  const { error } = await (await createClient()).from("objectifs").insert({
    eleve_id: champ(f, "eleve_id"),
    semaine: debutSemaine(semaine),
    matiere,
    type,
    nombre,
    detail: champ(f, "detail").slice(0, 300) || null,
  });
  rafraichir();
  return { ok: !error };
}

export async function supprimerObjectif(f: FormData) {
  if (!(await estAdmin())) return;
  await (await createClient()).from("objectifs").delete().eq("id", champ(f, "id"));
  rafraichir();
}

// Recopie les objectifs de la semaine précédente, décochés, si la semaine est encore vide
export async function copierSemainePrecedente(f: FormData) {
  const semaine = champ(f, "semaine");
  const eleve_id = champ(f, "eleve_id");
  if (!(await estAdmin()) || !estJour(semaine)) return;
  const debut = debutSemaine(semaine);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("objectifs")
    .select("semaine, matiere, type, nombre, detail")
    .eq("eleve_id", eleve_id)
    .in("semaine", [ajouterJours(debut, -7), debut])
    .order("created_at");
  if (error || data.length === 0 || data.some((o) => o.semaine === debut)) return;
  await supabase.from("objectifs").insert(data.map((o) => ({ ...o, eleve_id, semaine: debut })));
  rafraichir();
}

// L'élève coche ses objectifs (le RLS ne lui laisse modifier que « faits », et seulement les siens)
export async function cocherObjectif(id: string, faits: number): Promise<EtatSuivi> {
  if (!(await getProfilCourant()) || !Number.isInteger(faits)) return { ok: false };
  const { data, error } = await (await createClient()).from("objectifs").update({ faits }).eq("id", id).select("id");
  rafraichir();
  return { ok: !error && data.length === 1 };
}

export async function ajouterExamen(_: EtatSuivi | null, f: FormData): Promise<EtatSuivi> {
  const [matiere, type, jour] = [champ(f, "matiere"), champ(f, "type"), champ(f, "jour")];
  if (
    !(await estAdmin()) ||
    !estMatiere(matiere) ||
    !TYPES_EXAMEN.includes(type as TypeExamen) ||
    !estJour(jour) ||
    jour < aujourdHui()
  )
    return { ok: false };
  const { error } = await (await createClient())
    .from("examens")
    .insert({ eleve_id: champ(f, "eleve_id"), matiere, type, jour, chapitres: f.getAll("chapitres").map(String) });
  rafraichir();
  return { ok: !error };
}

export async function supprimerExamen(f: FormData) {
  if (!(await estAdmin())) return;
  await (await createClient()).from("examens").delete().eq("id", champ(f, "id"));
  rafraichir();
}

// L'élève a lu un commentaire
export async function marquerCommentaireLu(f: FormData) {
  await (await createClient()).rpc("marquer_commentaire_lu", { p_id: champ(f, "id") });
  rafraichir();
}
