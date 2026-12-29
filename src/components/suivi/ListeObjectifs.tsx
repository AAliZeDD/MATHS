import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { CasesObjectif } from "@/components/suivi/CasesObjectif";
import { PastilleMatiere } from "@/components/suivi/PastilleMatiere";
import { carte } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { dateDe } from "@/lib/calendrier";
import { matiereDe, nomMatiere } from "@/lib/matieres";
import type { Objectif } from "@/lib/suivi";

// Objectifs d'une semaine. L'élève les coche ; pour l'admin, les cases sont en lecture seule.
// apres : ce qui s'ajoute à la fin d'une ligne (ce que le site a compté, bouton supprimer)
export async function ListeObjectifs({
  objectifs,
  modifiable = false,
  retard = false,
  apres,
}: {
  objectifs: Objectif[];
  modifiable?: boolean;
  retard?: boolean;
  apres?: (o: Objectif) => ReactNode;
}) {
  const t = await getTranslations("Planning");
  const langue = (await getLocale()) as Locale;
  const format = await getFormatter();
  return (
    <ul className="flex flex-col gap-3">
      {objectifs.map((o) => {
        const matiere = matiereDe(o);
        const titre = `${nomMatiere(matiere, langue)} : ${t(`objectif_${o.type}`, { n: o.nombre })}`;
        return (
          <li key={o.id} className={`${carte} flex flex-wrap items-center gap-x-4 gap-y-3 ${retard ? "border-s-4 border-s-danger" : ""}`}>
            <PastilleMatiere code={matiere} />
            <div className="min-w-0 flex-1 basis-48">
              <p className={`font-semibold ${o.faits === o.nombre ? "text-muted line-through" : ""}`}>{titre}</p>
              {o.detail && (
                <p dir="auto" className="text-sm text-muted">
                  {o.detail}
                </p>
              )}
              {retard && (
                <p className="text-sm text-danger">
                  {t("semaineDu", { date: format.dateTime(dateDe(o.semaine), { day: "numeric", month: "long" }) })}
                </p>
              )}
            </div>
            <CasesObjectif id={o.id} nom={titre} nombre={o.nombre} faits={o.faits} modifiable={modifiable} />
            {apres?.(o)}
          </li>
        );
      })}
    </ul>
  );
}
