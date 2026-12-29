import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import type { ReactNode } from "react";
import { BadgeStatut } from "@/components/BadgeStatut";
import { PastilleMatiere } from "@/components/suivi/PastilleMatiere";
import { TitreExercice } from "@/components/TitreExercice";
import { carte } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { aujourdHui, dateDe, joursEntre } from "@/lib/calendrier";
import { matiereDe, nomMatiere } from "@/lib/matieres";
import type { ExamenPrepare } from "@/lib/suivi";

const BIENTOT = 7; // jours : à partir de là, le compte à rebours passe en rouge

// Examens à venir : compte à rebours et ce qu'il faut réviser avant.
// court : seulement la ligne du compte à rebours. apres : bouton supprimer de l'admin.
export async function ListeExamens({
  examens,
  court = false,
  apres,
}: {
  examens: ExamenPrepare[];
  court?: boolean;
  apres?: (e: ExamenPrepare) => ReactNode;
}) {
  const t = await getTranslations("Examens");
  const langue = (await getLocale()) as Locale;
  const format = await getFormatter();
  const jour = aujourdHui();
  return (
    <ul className="flex flex-col gap-3">
      {examens.map((e) => {
        const matiere = matiereDe(e);
        const reste = joursEntre(jour, e.jour);
        return (
          <li key={e.id} className={`${carte} flex flex-col gap-4`}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <PastilleMatiere code={matiere} />
              <div className="min-w-0 flex-1 basis-44">
                <h3 className="font-semibold">
                  {t(`type_${e.type}`)} · {nomMatiere(matiere, langue)}
                </h3>
                <p className="text-sm text-muted">
                  {format.dateTime(dateDe(e.jour), { weekday: "long", day: "numeric", month: "long" })}
                  {e.total > 0 && ` · ${t("resteExercices", { n: e.reste })}`}
                </p>
              </div>
              <p className={`text-xl font-bold ${reste <= BIENTOT ? "text-danger" : ""}`}>{t("dansJours", { n: reste })}</p>
            </div>
            {!court && (
              <div className="flex flex-col gap-2 border-t border-border pt-4">
                <h4 className="text-sm font-semibold">{t("aReviser")}</h4>
                {e.lecons.length === 0 && e.exercices.length === 0 ? (
                  <p className="text-sm text-muted">{t(e.total > 0 ? "toutReussi" : "sansContenu")}</p>
                ) : (
                  <ul className="flex flex-col divide-y divide-border">
                    {e.lecons.map((l) => (
                      <li key={l.id}>
                        <Link href={`/lecons/${l.id}`} className="flex min-h-12 items-center justify-between gap-3 py-2 hover:text-accent">
                          <TitreExercice exercice={l} className="min-w-0 font-medium" />
                          <span className="shrink-0 text-sm text-muted">{t("lecon")}</span>
                        </Link>
                      </li>
                    ))}
                    {e.exercices.map((x) => (
                      <li key={x.id}>
                        <Link href={`/exercices/${x.id}`} className="flex min-h-12 items-center justify-between gap-3 py-2 hover:text-accent">
                          <TitreExercice exercice={x} className="min-w-0 font-medium" />
                          <BadgeStatut statut={x.statut} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                {apres?.(e)}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
