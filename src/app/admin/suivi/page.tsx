import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import type { ReactNode } from "react";
import { EnTeteSuivi } from "@/components/suivi/EnTeteSuivi";
import { ListeExamens } from "@/components/suivi/ListeExamens";
import { ListeObjectifs } from "@/components/suivi/ListeObjectifs";
import { PastilleMatiere } from "@/components/suivi/PastilleMatiere";
import { SansEleve } from "@/components/suivi/SansEleve";
import { TitreExercice } from "@/components/TitreExercice";
import { boutonSecondaire, carte, Message } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { aujourdHui, dateDe, joursEntre, trimestreDe } from "@/lib/calendrier";
import { MATIERES, matiereDe, nomMatiere, trierParMatiere, type CodeMatiere } from "@/lib/matieres";
import { bilanNotes } from "@/lib/notes";
import { calculerStats, type EssaiStat } from "@/lib/statistiques";
import { createClient } from "@/lib/supabase/server";
import {
  activite,
  choisirEleve,
  joursDe,
  lireExamens,
  lireExercicesStatut,
  lireNotes,
  planningEnCours,
  preparerExamen,
} from "@/lib/suivi";
import { toutLire } from "@/lib/toutLire";

const DERNIERS_ESSAIS = 8;
const JOURS_OUBLI = 7; // une matière pas travaillée depuis 7 jours est signalée
const MAX_EXAMENS = 3;

type Essai = EssaiStat & { commentaires: { lu_at?: string | null }[] };

// Page « Suivi » de l'admin : tout ce qu'il faut savoir sur l'élève, d'un coup d'œil
export default async function PageSuivi({ searchParams }: PageProps<"/admin/suivi">) {
  const t = await getTranslations("TableauSuivi");
  const supabase = await createClient();
  const { eleves, eleve } = await choisirEleve(supabase, (await searchParams).eleve);
  if (!eleve)
    return (
      <Cadre>
        <EnTeteSuivi actif="suivi" eleves={eleves} />
        <SansEleve />
      </Cadre>
    );

  const tf = await getTranslations("Fiche");
  const tn = await getTranslations("Notes");
  const tp = await getTranslations("Planning");
  const te = await getTranslations("Examens");
  const langue = (await getLocale()) as Locale;
  const format = await getFormatter();
  const [exercices, essais, notes, planning, examens] = await Promise.all([
    lireExercicesStatut(supabase),
    toutLire<Essai>((de, a) =>
      supabase
        .from("tentatives")
        .select("*, commentaires(*)")
        .eq("eleve_id", eleve.id)
        .order("created_at")
        .order("id")
        .range(de, a),
    ),
    lireNotes(supabase, eleve.id),
    planningEnCours(supabase, eleve.id),
    lireExamens(supabase, eleve.id),
  ]);

  const jour = aujourdHui();
  const jours = activite(essais, jour);
  const parId = new Map(exercices.map((e) => [e.id, e]));
  const stats = calculerStats(trierParMatiere(exercices), essais);
  const bilan = notes && bilanNotes(notes.filter((n) => n.trimestre === trimestreDe(jour)));
  const derniers = essais
    .filter((e) => e.envoyee_at && parId.has(e.exercice_id))
    .sort((a, b) => b.envoyee_at!.localeCompare(a.envoyee_at!))
    .slice(0, DERNIERS_ESSAIS);

  // Dernier jour travaillé dans chaque matière qui a des exercices publiés
  const derniereFois = new Map<CodeMatiere, string>();
  for (const e of essais) {
    const exercice = parId.get(e.exercice_id);
    if (!exercice) continue;
    const code = matiereDe(exercice);
    for (const j of joursDe(e)) if (j > (derniereFois.get(code) ?? "")) derniereFois.set(code, j);
  }
  const avecContenu = new Set(exercices.filter((e) => e.publie).map((e) => matiereDe(e)));
  const oubliees = MATIERES.filter((m) => avecContenu.has(m.code)).flatMap(({ code }) => {
    const dernier = derniereFois.get(code);
    const depuis = dernier ? joursEntre(dernier, jour) : null;
    return depuis === null || depuis >= JOURS_OUBLI ? [{ code, depuis }] : [];
  });
  const vides = MATIERES.filter((m) => !avecContenu.has(m.code));

  const suite = eleves.length > 1 ? `?eleve=${eleve.id}` : "";
  const nombre = (n: number) => format.number(n, { maximumFractionDigits: 2 });

  return (
    <Cadre>
      <EnTeteSuivi actif="suivi" eleves={eleves} eleve={eleve} />
      {(!notes || !planning || !examens) && <Message type="erreur">{t("migration")}</Message>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Bloc titre={t("joursTravail")}>
          <p>
            {t.rich("joursTravailles", {
              n: jours.filter((j) => j.essais > 0).length,
              fort: (texte) => <strong className="text-2xl">{texte}</strong>,
            })}
          </p>
          <ol className="grid max-w-sm grid-cols-7 gap-1.5">
            {jours.slice(0, 7).map((j) => (
              <li key={j.jour} aria-hidden="true" className="text-center text-xs text-muted">
                {format.dateTime(dateDe(j.jour), { weekday: "short" })}
              </li>
            ))}
            {jours.map((j) => {
              const nom = `${format.dateTime(dateDe(j.jour), { day: "numeric", month: "long" })} : ${t("nbExercices", { n: j.essais })}`;
              return (
                <li
                  key={j.jour}
                  title={nom}
                  className={`flex aspect-square items-center justify-center rounded-lg text-sm ${
                    j.jour > jour
                      ? "text-muted opacity-40"
                      : j.essais === 0
                        ? "border border-border text-muted"
                        : j.essais < 3
                          ? "bg-[color-mix(in_srgb,var(--accent)_25%,var(--card))] font-semibold"
                          : "bg-accent font-semibold text-on-accent"
                  } ${j.jour === jour ? "ring-2 ring-accent" : ""}`}
                >
                  <span aria-hidden="true">{Number(j.jour.slice(8))}</span>
                  <span className="sr-only">{nom}</span>
                </li>
              );
            })}
          </ol>
          <p className="text-sm text-muted">{t("legendeJours")}</p>
        </Bloc>

        {bilan && (
          <Bloc titre={t("moyenne", { n: trimestreDe(jour) })} lien={`/admin/notes${suite}`} texteLien={t("ouvrirNotes")}>
            {bilan.generale ? (
              <>
                <p>
                  <span className="text-4xl font-bold">{nombre(bilan.generale.valeur)}</span>
                  <span className="text-muted"> / 20</span>
                  {bilan.generale.provisoire && <span className="block text-sm text-muted">{tn("provisoireGenerale")}</span>}
                </p>
                <div className="flex flex-col gap-2">
                  <h3 className="text-sm font-semibold">{tn("aRenforcer")}</h3>
                  {bilan.aRenforcer.length > 0 ? (
                    <ol className="flex flex-col gap-2">
                      {bilan.aRenforcer.map((code) => (
                        <li key={code} className="flex items-center gap-3">
                          <PastilleMatiere code={code} />
                          <span className="flex-1 font-medium">{nomMatiere(code, langue)}</span>
                          <span className="font-bold">{nombre(bilan.matieres.find((m) => m.code === code)!.moyenne!.valeur)}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="text-muted">{tn("rienARenforcer")}</p>
                  )}
                </div>
              </>
            ) : (
              <p className="text-muted">{tn("aucuneNote")}</p>
            )}
          </Bloc>
        )}
      </div>

      {planning && (
        <Bloc titre={tp("cetteSemaine")} lien={`/admin/planning${suite}`} texteLien={t("ouvrirPlanning")} nu>
          {planning.retard.length > 0 && (
            <>
              <h3 className="font-semibold text-danger">{tp("enRetard")}</h3>
              <ListeObjectifs objectifs={planning.retard} retard />
              <h3 className="font-semibold">{tp("cetteSemaine")}</h3>
            </>
          )}
          {planning.semaine.length > 0 ? (
            <ListeObjectifs objectifs={planning.semaine} />
          ) : (
            <p className={`${carte} text-muted`}>{tp("aucunAdmin")}</p>
          )}
        </Bloc>
      )}

      {examens && (
        <Bloc titre={te("prochains")} lien={`/admin/examens${suite}`} texteLien={t("ouvrirExamens")} nu>
          {examens.length > 0 ? (
            <ListeExamens examens={examens.slice(0, MAX_EXAMENS).map((e) => preparerExamen(e, exercices, []))} court />
          ) : (
            <p className={`${carte} text-muted`}>{te("aucunAdmin")}</p>
          )}
        </Bloc>
      )}

      <Bloc titre={t("derniersEssais")} lien="/admin/tentatives" texteLien={t("ouvrirTentatives")}>
        {derniers.length > 0 ? (
          <ul className="flex flex-col divide-y divide-border">
            {derniers.map((e) => {
              const exercice = parId.get(e.exercice_id)!;
              const commentaire =
                e.commentaires.length === 0 ? "aCommenter" : e.commentaires.some((c) => !c.lu_at) ? "pasLu" : "lu";
              return (
                <li key={e.id}>
                  <Link href={`/admin/tentatives/${e.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:text-accent">
                    <PastilleMatiere code={matiereDe(exercice)} />
                    <span className="flex min-w-0 flex-1 basis-48 flex-col">
                      <TitreExercice exercice={exercice} className="self-start font-medium" />
                      <span className="text-sm text-muted">
                        {format.dateTime(new Date(e.envoyee_at!), { dateStyle: "medium" })}
                        {e.type_erreur && ` · ${tf(`erreur_${e.type_erreur}`)}`}
                      </span>
                    </span>
                    <span className="flex flex-col items-end text-sm">
                      <span className="font-semibold">{e.auto_evaluation ? tf(`eval_${e.auto_evaluation}`) : t("sansBilan")}</span>
                      <span className={commentaire === "aCommenter" ? "text-accent" : "text-muted"}>{t(`com_${commentaire}`)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-muted">{t("aucunEssai")}</p>
        )}
      </Bloc>

      <div className="grid gap-6 lg:grid-cols-2">
        <Bloc titre={t("erreurs")} lien={`/admin/statistiques${suite}`} texteLien={t("ouvrirStats")}>
          {stats.typesErreur.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {stats.typesErreur.slice(0, 3).map(({ type, nombre: n, chapitre }) => (
                <li key={type} className="flex items-baseline justify-between gap-3">
                  <span>
                    <span className="font-medium">{tf(`erreur_${type}`)}</span>
                    {chapitre && <span className="block text-sm text-muted"><bdi>{chapitre}</bdi></span>}
                  </span>
                  <strong>{n}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">{t("aucuneErreur")}</p>
          )}
        </Bloc>

        <Bloc titre={t("oubliees")}>
          {oubliees.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {oubliees.map(({ code, depuis }) => (
                <li key={code} className="flex items-center gap-3">
                  <PastilleMatiere code={code} />
                  <span className="flex-1 font-medium">{nomMatiere(code, langue)}</span>
                  <span className="text-sm text-muted">{depuis === null ? t("jamais") : t("ilYA", { n: depuis })}</span>
                </li>
              ))}
            </ul>
          ) : (
            avecContenu.size > 0 && <p className="text-muted">{t("aucuneOubliee")}</p>
          )}
          {vides.length > 0 && (
            <p className="text-sm text-muted">
              {t("sansContenu", { matieres: format.list(vides.map((m) => m[langue]), { type: "conjunction" }) })}
            </p>
          )}
        </Bloc>
      </div>
    </Cadre>
  );
}

function Cadre({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">{children}</div>;
}

// nu : le contenu a déjà ses propres cartes
function Bloc({
  titre,
  lien,
  texteLien,
  nu = false,
  children,
}: {
  titre: string;
  lien?: string;
  texteLien?: string;
  nu?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={`flex min-w-0 flex-col gap-4 ${nu ? "" : carte}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{titre}</h2>
        {lien && (
          <Link href={lien} className={`${boutonSecondaire} text-sm`}>
            {texteLien}
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
