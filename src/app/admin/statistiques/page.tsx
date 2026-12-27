import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { ChoixMatiere } from "@/components/ChoixMatiere";
import { EnTete } from "@/components/EnTete";
import { TitreExercice } from "@/components/TitreExercice";
import { carte } from "@/components/ui";
import { traductionDisponible } from "@/lib/exercices";
import type { Locale } from "@/i18n/config";
import { estMatiere, infosMatiere, nomMatiere, trierParMatiere } from "@/lib/matieres";
import { calculerStats, type EssaiStat, type ExerciceStat } from "@/lib/statistiques";
import { createClient } from "@/lib/supabase/server";
import { toutLire } from "@/lib/toutLire";
import type { AutoEvaluation } from "@/lib/types";

const RESULTATS = ["reussi", "moitie", "rate"] as const;
const COULEURS = { reussi: "bg-etat-reussi", moitie: "bg-etat-moitie", rate: "bg-etat-rate", reste: "bg-border" };

// Tableau de bord de l'admin : où l'élève réussit, où il bloque
export default async function PageStatistiques({ searchParams }: PageProps<"/admin/statistiques">) {
  const { eleve: choix, matiere: choixMatiere } = await searchParams;
  const matiere = estMatiere(choixMatiere) ? choixMatiere : null;
  const langue = (await getLocale()) as Locale;
  const t = await getTranslations("Stats");
  const tm = await getTranslations("Matieres");
  const tf = await getTranslations("Fiche");
  const format = await getFormatter();
  const supabase = await createClient();

  const { data: eleves } = await supabase.from("profils").select("id, nom").eq("role", "eleve").order("created_at");
  const eleve = eleves?.find((e) => e.id === choix) ?? eleves?.[0];

  const [exercices, essais, migration] = await Promise.all([
    toutLire<ExerciceStat>((de, a) =>
      supabase
        .from("exercices_avec_statut")
        .select("*")
        .order("chapitre_ordre", { ascending: true, nullsFirst: false })
        .order("created_at")
        .order("id")
        .range(de, a),
    ),
    eleve
      ? toutLire<EssaiStat>((de, a) =>
          supabase
            .from("tentatives")
            .select("*")
            .eq("eleve_id", eleve.id)
            .order("created_at")
            .order("id")
            .range(de, a),
        )
      : Promise.resolve([]),
    traductionDisponible(supabase),
  ]);
  const stats = calculerStats(trierParMatiere(exercices), essais, matiere);
  const maxType = stats.typesErreur[0]?.nombre ?? 1;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">
          {t("titre")}
          {eleve?.nom && ` · ${eleve.nom}`}
        </h1>
        {eleves && eleves.length > 1 && (
          <nav className="flex flex-wrap gap-2">
            {eleves.map((e) => (
              <Link
                key={e.id}
                href={`/admin/statistiques?eleve=${e.id}${matiere ? `&matiere=${matiere}` : ""}`}
                aria-current={e.id === eleve?.id ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-xl border px-4 text-sm font-semibold ${
                  e.id === eleve?.id ? "border-accent text-accent" : "border-border hover:border-accent"
                }`}
              >
                {e.nom || "—"}
              </Link>
            ))}
          </nav>
        )}
      </div>

      <ChoixMatiere
        base="/admin/statistiques"
        active={matiere}
        toutes
        params={eleve && eleve.id !== eleves?.[0]?.id ? { eleve: eleve.id } : {}}
      />

      {!eleve ? (
        <p className={`${carte} text-muted`}>{t("aucunEleve")}</p>
      ) : stats.faits === 0 ? (
        <p className={`${carte} text-muted`}>{t(matiere ? "aucuneMatiere" : "aucune", { nom: eleve.nom || "—" })}</p>
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Chiffre label={t("reussis")} valeur={stats.reussis} detail={t("surTotal", { n: stats.total })} />
            <Chiffre label={t("premierCoup")} valeur={stats.premierCoup} detail={t("surFaits", { n: stats.faits })} />
            <Chiffre label={t("trenteJours")} valeur={stats.essais30Jours} />
            <Chiffre label={t("aReviser")} valeur={stats.aReviser} />
          </dl>

          <section className={`${carte} flex flex-col gap-5`}>
            <div>
              <h2 className="text-lg font-semibold">{t(matiere ? "parChapitre" : "parMatiere")}</h2>
              <p className="text-sm text-muted">{t("aideChapitre")}</p>
            </div>
            <ul className="flex flex-col gap-5">
              {matiere
                ? stats.chapitres.map((c) => (
                    <BarreResultats key={c.id ?? "aucun"} nom={c.nom ?? t("sansChapitre")} resultats={c} t={t} />
                  ))
                : stats.matieres.map((m) => (
                    <BarreResultats
                      key={m.code}
                      nom={nomMatiere(m.code, langue)}
                      detail={tm("coefficient", { n: infosMatiere(m.code).coefficient })}
                      resultats={m}
                      t={t}
                    />
                  ))}
            </ul>
          </section>

          <section className={`${carte} flex flex-col gap-4`}>
            <div>
              <h2 className="text-lg font-semibold">{t("erreursFrequentes")}</h2>
              <p className="text-sm text-muted">{t("aideErreurs")}</p>
            </div>
            {stats.typesErreur.length > 0 ? (
              <ul className="flex flex-col gap-4">
                {stats.typesErreur.map(({ type, nombre, chapitre }) => (
                  <li key={type} className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="font-medium">{tf(`erreur_${type}`)}</span>
                      <span className="text-sm text-muted">
                        <strong className="text-text">{nombre}</strong>
                        {chapitre && (
                          <>
                            {" · "}
                            <bdi>{t("surtoutEn", { chapitre })}</bdi>
                          </>
                        )}
                      </span>
                    </div>
                    <div className="h-3" aria-hidden="true">
                      <div className="h-full rounded-e bg-accent" style={{ width: `${(nombre / maxType) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">{migration === false ? t("typeMigration") : t("pasDeType")}</p>
            )}
          </section>

          <section className={`${carte} flex flex-col gap-3`}>
            <h2 className="text-lg font-semibold">{t("bloquants")}</h2>
            {stats.bloquants.length > 0 ? (
              <ul className="flex flex-col divide-y divide-border">
                {stats.bloquants.map(({ exercice, echecs }) => (
                  <li key={exercice.id}>
                    <Link
                      href={`/exercices/${exercice.id}`}
                      className="flex min-h-12 flex-wrap items-center justify-between gap-2 py-2 hover:text-accent"
                    >
                      <TitreExercice exercice={exercice} className="font-medium" />
                      <span className="text-sm text-muted">{t("nbEchecs", { n: echecs })}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">{t("aucunBloquant")}</p>
            )}
          </section>

          <section className={`${carte} flex flex-col gap-3`}>
            <h2 className="text-lg font-semibold">{t("dernieresErreurs")}</h2>
            {stats.dernieresErreurs.length > 0 ? (
              <ul className="flex flex-col divide-y divide-border">
                {stats.dernieresErreurs.map(({ essai, exercice }) => (
                  <li key={essai.id}>
                    <Link href={`/admin/tentatives/${essai.id}`} className="flex flex-col gap-1 py-3 hover:text-accent">
                      <span dir="auto" className="whitespace-pre-wrap [unicode-bidi:plaintext]">
                        {essai.mon_erreur}
                      </span>
                      <span className="text-sm text-muted">
                        <TitreExercice exercice={exercice} /> ·{" "}
                        {format.dateTime(new Date(essai.created_at), { dateStyle: "medium" })}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">{t("pasErreurs")}</p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function Chiffre({ label, valeur, detail }: { label: string; valeur: number; detail?: string }) {
  return (
    <div className={`${carte} flex flex-col gap-1`}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-auto">
        <span className="text-3xl font-bold">{valeur}</span>
        {detail && <span className="block text-sm text-muted">{detail}</span>}
      </dd>
    </div>
  );
}

// Une barre par matière ou par chapitre : réussi, à moitié, raté, puis ce qui reste. Les nombres sont écrits dessous.
function BarreResultats({
  nom,
  detail,
  resultats,
  t,
}: {
  nom: string;
  detail?: string;
  resultats: { total: number } & Record<AutoEvaluation, number>;
  t: Awaited<ReturnType<typeof getTranslations<"Stats">>>;
}) {
  const reste = resultats.total - resultats.reussi - resultats.moitie - resultats.rate;
  const parts = [...RESULTATS.map((r) => ({ cle: r, n: resultats[r] })), { cle: "reste" as const, n: reste }].filter(
    (p) => p.n > 0,
  );
  return (
    <li className="flex flex-col gap-2">
      <h3 className="font-medium">
        <bdi>{nom}</bdi>
        {detail && <span className="text-sm font-normal text-muted"> · {detail}</span>}
      </h3>
      <div className="flex h-3 gap-0.5" aria-hidden="true">
        {parts.map((p) => (
          <div
            key={p.cle}
            title={t("compte", { nom: t(p.cle), n: p.n })}
            className={`first:rounded-s last:rounded-e ${COULEURS[p.cle]}`}
            style={{ flexGrow: p.n, flexBasis: 0 }}
          />
        ))}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {parts.map((p) => (
          <li key={p.cle} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-full ${COULEURS[p.cle]}`} aria-hidden="true" />
            {t("compte", { nom: t(p.cle), n: p.n })}
          </li>
        ))}
      </ul>
    </li>
  );
}
