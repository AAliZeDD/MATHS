import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { ajouterObjectif, copierSemainePrecedente, supprimerObjectif } from "@/app/actions/suivi";
import { EnTeteSuivi } from "@/components/suivi/EnTeteSuivi";
import { FormulaireSuivi } from "@/components/suivi/FormulaireSuivi";
import { ListeObjectifs } from "@/components/suivi/ListeObjectifs";
import { SansEleve } from "@/components/suivi/SansEleve";
import { boutonSecondaire, carte, champSuivi, Message } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { ajouterJours, aujourdHui, dateDe, debutSemaine, estJour } from "@/lib/calendrier";
import { MATIERE_PAR_DEFAUT, MATIERES, matiereDe } from "@/lib/matieres";
import { jourDe } from "@/lib/revision";
import { typeDe } from "@/lib/rubriques";
import { createClient } from "@/lib/supabase/server";
import { choisirEleve, lireObjectifs, TYPES_OBJECTIF, type Objectif } from "@/lib/suivi";

type EssaiFini = { envoyee_at: string; exercices: { matiere?: string | null; type?: string | null; chapitres: { matiere?: string | null } | null } | null };

// Objectifs de l'élève, semaine par semaine (?semaine=AAAA-MM-JJ, un dimanche)
export default async function PagePlanning({ searchParams }: PageProps<"/admin/planning">) {
  const { eleve: choix, semaine: demandee } = await searchParams;
  const t = await getTranslations("Planning");
  const langue = (await getLocale()) as Locale;
  const format = await getFormatter();
  const supabase = await createClient();
  const { eleves, eleve } = await choisirEleve(supabase, choix);
  const actuelle = debutSemaine(aujourdHui());
  const semaine = estJour(demandee) ? debutSemaine(demandee) : actuelle;
  const fin = ajouterJours(semaine, 6);

  // Les essais terminés cette semaine, pour comparer avec ce que l'élève a coché
  const [objectifs, essais] = eleve
    ? await Promise.all([
        lireObjectifs(supabase, eleve.id, semaine),
        supabase
          .from("tentatives")
          .select("envoyee_at, exercices(*, chapitres(*))")
          .eq("eleve_id", eleve.id)
          .not("auto_evaluation", "is", null)
          .gte("envoyee_at", `${ajouterJours(semaine, -1)}T00:00:00Z`)
          .lte("envoyee_at", `${ajouterJours(semaine, 7)}T23:59:59Z`)
          .then(({ data }) =>
            ((data ?? []) as unknown as EssaiFini[]).filter((e) => {
              const jour = jourDe(e.envoyee_at);
              return e.exercices && jour >= semaine && jour <= fin;
            }),
          ),
      ])
    : [[], []];

  const comptes = (o: Objectif) =>
    essais.filter((e) => matiereDe(e.exercices!.chapitres ?? e.exercices!) === o.matiere && typeDe(e.exercices!) === o.type).length;
  const lien = (s: string) => `/admin/planning?${eleves.length > 1 ? `eleve=${eleve?.id}&` : ""}semaine=${s}`;
  const jourMois = (jour: string) => format.dateTime(dateDe(jour), { day: "numeric", month: "long" });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTeteSuivi actif="planning" eleves={eleves} eleve={eleve} />
      {!eleve ? (
        <SansEleve />
      ) : !objectifs ? (
        <Message type="erreur">{t("migration")}</Message>
      ) : (
        <>
          <nav aria-label={t("semaines")} className="flex flex-wrap items-center justify-between gap-3">
            <Link href={lien(ajouterJours(semaine, -7))} className={boutonSecondaire}>
              {t("precedente")}
            </Link>
            <h2 className="order-first w-full text-center font-semibold sm:order-none sm:w-auto">
              {semaine === actuelle && `${t("cetteSemaine")} · `}
              {t("du", { debut: jourMois(semaine), fin: jourMois(fin) })}
            </h2>
            <Link href={lien(ajouterJours(semaine, 7))} className={boutonSecondaire}>
              {t("suivante")}
            </Link>
          </nav>

          {objectifs.length > 0 ? (
            <ListeObjectifs
              objectifs={objectifs}
              apres={(o) => (
                <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:ps-14">
                  <span className="text-sm text-muted">
                    {(o.type === "exercice" || o.type === "sujet") && t("surLeSite", { n: comptes(o) })}
                  </span>
                  <form action={supprimerObjectif}>
                    <input type="hidden" name="id" value={o.id} />
                    <button type="submit" className="min-h-11 rounded-lg px-3 text-sm font-semibold text-danger">
                      {t("supprimer")}
                    </button>
                  </form>
                </div>
              )}
            />
          ) : (
            <div className={`${carte} flex flex-col items-start gap-3`}>
              <p className="text-muted">{t("aucunAdmin")}</p>
              <form action={copierSemainePrecedente}>
                <input type="hidden" name="eleve_id" value={eleve.id} />
                <input type="hidden" name="semaine" value={semaine} />
                <button type="submit" className={boutonSecondaire}>
                  {t("copier")}
                </button>
              </form>
            </div>
          )}

          <section className={`${carte} flex flex-col gap-4`}>
            <h2 className="text-lg font-semibold">{t("nouvel")}</h2>
            <FormulaireSuivi action={ajouterObjectif}>
              <input type="hidden" name="eleve_id" value={eleve.id} />
              <input type="hidden" name="semaine" value={semaine} />
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">{t("matiere")}</span>
                  <select name="matiere" defaultValue={MATIERE_PAR_DEFAUT} className={champSuivi}>
                    {MATIERES.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m[langue]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">{t("quoi")}</span>
                  <select name="type" className={champSuivi}>
                    {TYPES_OBJECTIF.map((type) => (
                      <option key={type} value={type}>
                        {t(`type_${type}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">{t("nombre")}</span>
                  <input type="number" name="nombre" min={1} max={20} defaultValue={1} required className={champSuivi} />
                </label>
                <label className="flex flex-col gap-1.5 sm:col-span-3">
                  <span className="text-sm font-medium">{t("detail")}</span>
                  <input name="detail" dir="auto" maxLength={300} placeholder={t("exempleDetail")} className={champSuivi} />
                </label>
              </div>
            </FormulaireSuivi>
          </section>
        </>
      )}
    </div>
  );
}
