import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { marquerCommentaireLu } from "@/app/actions/suivi";
import { EnTete } from "@/components/EnTete";
import { ListeExamens } from "@/components/suivi/ListeExamens";
import { ListeObjectifs } from "@/components/suivi/ListeObjectifs";
import { TitreExercice } from "@/components/TitreExercice";
import { boutonPrincipal, boutonSecondaire, carte } from "@/components/ui";
import { getProfilCourant } from "@/lib/auth";
import type { Locale } from "@/i18n/config";
import { MATIERES, matiereDe, nomMatiere } from "@/lib/matieres";
import { typeDe } from "@/lib/rubriques";
import { parExercice, prochaineRevision, type Essai } from "@/lib/revision";
import { createClient } from "@/lib/supabase/server";
import { lireCommentairesNouveaux, lireExamens, planningEnCours, preparerExamen, type LigneStatut } from "@/lib/suivi";
import { toutLire } from "@/lib/toutLire";

type LigneListe = LigneStatut;

const MAX_A_FAIRE = 5;
const MAX_PROCHAINES = 5;
const MAX_EXAMENS = 3;

// Accueil de l'élève : commentaires reçus, prochains examens, objectifs de la semaine, puis à réviser aujourd'hui, à continuer, à faire. L'admin arrive sur la page Suivi.
export default async function Accueil() {
  const profil = await getProfilCourant();
  if (profil?.role === "admin") redirect("/admin/suivi");

  const t = await getTranslations("Accueil");
  const langue = (await getLocale()) as Locale;
  const format = await getFormatter();
  const supabase = await createClient();

  // Le RLS ne renvoie à l'élève que les exercices publiés et ses propres tentatives
  // planning, examens, commentaires : null tant que la migration 8 n'est pas appliquée
  const [exercices, essais, planning, examens, commentaires] = await Promise.all([
    toutLire<LigneListe>((de, a) =>
      supabase
        .from("exercices_avec_statut")
        .select("*")
        .order("chapitre_ordre", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true })
        .order("id")
        .range(de, a),
    ),
    toutLire<Essai>((de, a) =>
      supabase
        .from("tentatives")
        .select("exercice_id, numero, created_at, envoyee_at, auto_evaluation")
        .order("created_at")
        .order("id")
        .range(de, a),
    ),
    profil ? planningEnCours(supabase, profil.id) : null,
    profil ? lireExamens(supabase, profil.id) : null,
    lireCommentairesNouveaux(supabase),
  ]);

  const essaisPar = parExercice(essais);
  const suivis = exercices.map((exercice) => {
    const liste = essaisPar.get(exercice.id) ?? [];
    const dernier = liste.reduce<Essai | null>((d, e) => (!d || e.numero > d.numero ? e : d), null);
    return { exercice, dernier, revision: prochaineRevision(liste) };
  });

  // Pendant un essai, les commentaires sur les essais précédents restent cachés, comme l'historique
  const essaiOuvert = new Set(suivis.filter((s) => s.dernier && !s.dernier.auto_evaluation).map((s) => s.exercice.id));
  const nouveauxCommentaires = (commentaires ?? []).filter(
    (c) => c.tentatives?.exercices && !essaiOuvert.has(c.tentatives.exercice_id),
  );

  const revisions = suivis
    .flatMap(({ exercice, revision }) => (revision ? [{ exercice, revision }] : []))
    .sort((a, b) => a.revision.le.localeCompare(b.revision.le));
  const aReviser = revisions.filter((r) => r.revision.due);
  const prochaines = revisions.filter((r) => !r.revision.due).slice(0, MAX_PROCHAINES);
  const aContinuer = suivis.filter((s) => s.dernier && !s.dernier.auto_evaluation);
  // Les sujets d'examen se choisissent dans leur rubrique : ils ne sont pas proposés dans « À faire »
  const nouveaux = suivis.filter((s) => !s.dernier && typeDe(s.exercice) === "exercice");
  const aFaire = alterner(nouveaux.map((s) => s.exercice)).slice(0, MAX_A_FAIRE);
  // Matière, puis un détail (chapitre, motif de révision, date...)
  const noter = (e: LigneListe, detail?: string | null) =>
    [nomMatiere(matiereDe(e), langue), typeDe(e) === "sujet" && t("sujet"), detail].filter(Boolean).join(" · ");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      {profil?.nom && <h1 className="text-2xl font-bold">{t("bonjour", { nom: profil.nom })}</h1>}

      {nouveauxCommentaires.length > 0 && (
        <Section titre={t("commentaires")} nombre={nouveauxCommentaires.length}>
          <Liste>
            {nouveauxCommentaires.map((c) => (
              <li key={c.id} className={`${carte} flex flex-col gap-3 border-s-4 border-s-accent`}>
                <p className="text-sm text-muted">
                  <TitreExercice exercice={c.tentatives!.exercices!} /> · {t("tentative", { n: c.tentatives!.numero })}
                </p>
                <p dir="auto" className="whitespace-pre-wrap [unicode-bidi:plaintext]">
                  {c.contenu}
                </p>
                <div className="flex flex-wrap gap-3">
                  <form action={marquerCommentaireLu}>
                    <input type="hidden" name="id" value={c.id} />
                    <button type="submit" className={boutonPrincipal}>
                      {t("jaiLu")}
                    </button>
                  </form>
                  <Link href={`/exercices/${c.tentatives!.exercice_id}/historique`} className={boutonSecondaire}>
                    {t("voirEssai")}
                  </Link>
                </div>
              </li>
            ))}
          </Liste>
        </Section>
      )}

      {planning && planning.retard.length > 0 && (
        <Section titre={t("enRetard")} nombre={planning.retard.length}>
          <ListeObjectifs objectifs={planning.retard} modifiable retard />
        </Section>
      )}
      {planning && planning.semaine.length > 0 && (
        <Section titre={t("maSemaine")}>
          <ListeObjectifs objectifs={planning.semaine} modifiable />
        </Section>
      )}

      {examens && examens.length > 0 && (
        <Section titre={t("examens")} nombre={examens.length}>
          <ListeExamens examens={examens.slice(0, MAX_EXAMENS).map((e) => preparerExamen(e, exercices, []))} court />
          <Link href="/examens" className={`${boutonSecondaire} self-start`}>
            {t("quoiReviser")}
          </Link>
        </Section>
      )}

      <Section titre={t("aReviser")} nombre={aReviser.length}>
        {aReviser.length > 0 ? (
          <>
            <p className="text-muted">{t("aideReviser")}</p>
            <Liste>
              {aReviser.map(({ exercice, revision }) => (
                <Ligne key={exercice.id} exercice={exercice} note={noter(exercice, t(`motif_${revision.motif}`))} important />
              ))}
            </Liste>
          </>
        ) : (
          <p className={`${carte} text-muted`}>{t("rienAReviser")}</p>
        )}
      </Section>

      {aContinuer.length > 0 && (
        <Section titre={t("aContinuer")} nombre={aContinuer.length}>
          <Liste>
            {aContinuer.map(({ exercice, dernier }) => (
              <Ligne
                key={exercice.id}
                exercice={exercice}
                note={noter(exercice, dernier!.envoyee_at ? t("bilanAFaire") : t("brouillonAFinir"))}
              />
            ))}
          </Liste>
        </Section>
      )}

      <Section titre={t("aFaire")} nombre={nouveaux.length}>
        {nouveaux.length > 0 ? (
          <Liste>
            {aFaire.map((exercice) => (
              <Ligne key={exercice.id} exercice={exercice} note={noter(exercice, exercice.chapitre_nom)} />
            ))}
          </Liste>
        ) : (
          <p className={`${carte} text-muted`}>{exercices.length > 0 ? t("toutFait") : t("aucunExercice")}</p>
        )}
        <Link href="/exercices" className={`${boutonSecondaire} self-start`}>
          {t("toutVoir")}
        </Link>
      </Section>

      {prochaines.length > 0 && (
        <Section titre={t("prochaines")}>
          <Liste>
            {prochaines.map(({ exercice, revision }) => (
              <Ligne
                key={exercice.id}
                exercice={exercice}
                note={noter(
                  exercice,
                  format.dateTime(new Date(`${revision.le}T12:00:00Z`), {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  }),
                )}
              />
            ))}
          </Liste>
        </Section>
      )}
    </div>
  );
}

// Un exercice de chaque matière à tour de rôle (coefficients les plus forts d'abord), pour ne pas
// proposer cinq fois la même matière
function alterner(exercices: LigneListe[]): LigneListe[] {
  const files = MATIERES.map((m) => exercices.filter((e) => matiereDe(e) === m.code));
  const plusLongue = Math.max(0, ...files.map((f) => f.length));
  return Array.from({ length: plusLongue }, (_, i) => files.flatMap((f) => f.slice(i, i + 1))).flat();
}

function Section({ titre, nombre, children }: { titre: string; nombre?: number; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-xl font-bold">
        {titre}
        {nombre ? (
          <span className="rounded-full border border-border px-2.5 py-0.5 text-sm text-muted">{nombre}</span>
        ) : null}
      </h2>
      {children}
    </section>
  );
}

function Liste({ children }: { children: ReactNode }) {
  return <ul className="flex flex-col gap-3">{children}</ul>;
}

function Ligne({ exercice, note, important }: { exercice: LigneListe; note: string | null; important?: boolean }) {
  return (
    <li>
      <Link
        href={`/exercices/${exercice.id}`}
        className={`${carte} flex min-h-20 flex-col items-start justify-center gap-1 transition-colors hover:border-accent ${
          important ? "border-s-4 border-s-accent" : ""
        }`}
      >
        <TitreExercice exercice={exercice} className="text-lg font-semibold" />
        {note && <span className="text-sm text-muted">{note}</span>}
      </Link>
    </li>
  );
}
