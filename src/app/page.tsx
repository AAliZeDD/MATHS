import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { EnTete } from "@/components/EnTete";
import type { Statut } from "@/components/BadgeStatut";
import { TitreExercice } from "@/components/TitreExercice";
import { boutonSecondaire, carte } from "@/components/ui";
import { getProfilCourant } from "@/lib/auth";
import type { LigneExercice } from "@/lib/bilingue";
import type { Locale } from "@/i18n/config";
import { MATIERES, matiereDe, nomMatiere } from "@/lib/matieres";
import { parExercice, prochaineRevision, type Essai } from "@/lib/revision";
import { createClient } from "@/lib/supabase/server";
import { toutLire } from "@/lib/toutLire";

type LigneListe = LigneExercice & {
  id: string;
  chapitre_nom: string | null;
  matiere?: string | null;
  statut: Statut;
};

const MAX_A_FAIRE = 5;
const MAX_PROCHAINES = 5;

// Accueil de l'élève : à réviser aujourd'hui, à continuer, à faire. L'admin arrive sur les statistiques.
export default async function Accueil() {
  const profil = await getProfilCourant();
  if (profil?.role === "admin") redirect("/admin/statistiques");

  const t = await getTranslations("Accueil");
  const tm = await getTranslations("Matieres");
  const langue = (await getLocale()) as Locale;
  const format = await getFormatter();
  const supabase = await createClient();

  // Le RLS ne renvoie à l'élève que les exercices publiés et ses propres tentatives
  const [exercices, essais] = await Promise.all([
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
  ]);

  const essaisPar = parExercice(essais);
  const suivis = exercices.map((exercice) => {
    const liste = essaisPar.get(exercice.id) ?? [];
    const dernier = liste.reduce<Essai | null>((d, e) => (!d || e.numero > d.numero ? e : d), null);
    return { exercice, dernier, revision: prochaineRevision(liste) };
  });

  const revisions = suivis
    .flatMap(({ exercice, revision }) => (revision ? [{ exercice, revision }] : []))
    .sort((a, b) => a.revision.le.localeCompare(b.revision.le));
  const aReviser = revisions.filter((r) => r.revision.due);
  const prochaines = revisions.filter((r) => !r.revision.due).slice(0, MAX_PROCHAINES);
  const aContinuer = suivis.filter((s) => s.dernier && !s.dernier.auto_evaluation);
  const nouveaux = suivis.filter((s) => !s.dernier);
  const aFaire = alterner(nouveaux.map((s) => s.exercice)).slice(0, MAX_A_FAIRE);
  const matieres = MATIERES.map((m) => {
    const siens = exercices.filter((e) => matiereDe(e) === m.code);
    return { ...m, total: siens.length, reussis: siens.filter((e) => e.statut === "reussi").length };
  });
  // Matière, puis un détail (chapitre, motif de révision, date...)
  const noter = (e: LigneListe, detail?: string | null) =>
    [nomMatiere(matiereDe(e), langue), detail].filter(Boolean).join(" · ");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      {profil?.nom && <h1 className="text-2xl font-bold">{t("bonjour", { nom: profil.nom })}</h1>}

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

      <Section titre={tm("mesMatieres")}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {matieres.map((m) => (
            <li key={m.code}>
              <Link
                href={`/exercices?matiere=${m.code}`}
                className="flex h-full min-h-24 flex-col gap-1 rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-accent"
              >
                <span className="font-semibold">{m[langue]}</span>
                <span className="text-sm text-muted">{tm("coefficient", { n: m.coefficient })}</span>
                <span className="mt-auto text-sm text-muted">
                  {m.total > 0 ? tm("avancement", { n: m.reussis, total: m.total }) : tm("vide")}
                </span>
                {m.total > 0 && (
                  <span className="h-1.5 overflow-hidden rounded-full bg-border" aria-hidden="true">
                    <span className="block h-full bg-accent" style={{ width: `${(m.reussis / m.total) * 100}%` }} />
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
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
