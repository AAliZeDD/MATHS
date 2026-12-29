import { getTranslations } from "next-intl/server";
import { ajouterExamen, supprimerExamen } from "@/app/actions/suivi";
import { MatiereEtChapitres } from "@/components/suivi/ChampsExamen";
import { EnTeteSuivi } from "@/components/suivi/EnTeteSuivi";
import { FormulaireSuivi } from "@/components/suivi/FormulaireSuivi";
import { ListeExamens } from "@/components/suivi/ListeExamens";
import { SansEleve } from "@/components/suivi/SansEleve";
import { carte, champSuivi, Message } from "@/components/ui";
import { aujourdHui } from "@/lib/calendrier";
import { createClient } from "@/lib/supabase/server";
import { choisirEleve, examensPrepares, TYPES_EXAMEN } from "@/lib/suivi";
import type { Chapitre } from "@/lib/types";

// Dates des devoirs et compositions de l'élève
export default async function PageExamens({ searchParams }: PageProps<"/admin/examens">) {
  const t = await getTranslations("Examens");
  const supabase = await createClient();
  const { eleves, eleve } = await choisirEleve(supabase, (await searchParams).eleve);
  const [examens, { data: chapitres }] = await Promise.all([
    eleve ? examensPrepares(supabase, eleve.id) : [],
    supabase.from("chapitres").select("*").order("ordre").order("nom"),
  ]);
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTeteSuivi actif="examens" eleves={eleves} eleve={eleve} />
      {!eleve ? (
        <SansEleve />
      ) : !examens ? (
        <Message type="erreur">{t("migration")}</Message>
      ) : (
        <>
          <section className={`${carte} flex flex-col gap-4`}>
            <h2 className="text-lg font-semibold">{t("nouvel")}</h2>
            <FormulaireSuivi action={ajouterExamen}>
              <input type="hidden" name="eleve_id" value={eleve.id} />
              <div className="grid gap-4 sm:grid-cols-3">
                <MatiereEtChapitres chapitres={(chapitres ?? []) as Chapitre[]} />
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">{t("type")}</span>
                  <select name="type" className={champSuivi}>
                    {TYPES_EXAMEN.map((type) => (
                      <option key={type} value={type}>
                        {t(`type_${type}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">{t("date")}</span>
                  <input type="date" name="jour" min={aujourdHui()} required className={champSuivi} />
                </label>
              </div>
            </FormulaireSuivi>
          </section>
          {examens.length > 0 ? (
            <ListeExamens
              examens={examens}
              apres={(e) => (
                <form action={supprimerExamen} className="self-end">
                  <input type="hidden" name="id" value={e.id} />
                  <button type="submit" className="min-h-11 rounded-lg px-3 text-sm font-semibold text-danger">
                    {t("supprimer")}
                  </button>
                </form>
              )}
            />
          ) : (
            <p className={`${carte} text-muted`}>{t("aucunAdmin")}</p>
          )}
        </>
      )}
    </div>
  );
}
