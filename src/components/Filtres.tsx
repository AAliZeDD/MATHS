"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { MATIERES, matiereDe, type CodeMatiere } from "@/lib/matieres";
import type { Chapitre } from "@/lib/types";

export type ValeursFiltres = { chapitre: string; difficulte: string; statut: string };

const STATUTS = ["nouveau", "en_cours", "a_refaire", "reussi"] as const;
const select =
  "min-h-11 w-full rounded-xl border border-border bg-card px-3 text-text outline-none focus:border-accent";

const options = (chapitres: Chapitre[]) =>
  chapitres.map((c) => (
    <option key={c.id} value={c.id}>
      {c.nom}
    </option>
  ));

// Filtres de la liste : chaque changement met à jour l'URL (?chapitre=...&difficulte=...&statut=...)
// matiere : déjà choisie au-dessus (ChoixMatiere) ; sans choix, les chapitres sont groupés par matière.
export function Filtres({
  chapitres,
  matiere,
  valeurs,
}: {
  chapitres: Chapitre[];
  matiere: CodeMatiere | null;
  valeurs: ValeursFiltres;
}) {
  const langue = useLocale() as Locale;
  const t = useTranslations("Liste");
  const ts = useTranslations("Statut");
  const router = useRouter();
  const pathname = usePathname();

  function changer(cle: keyof ValeursFiltres, valeur: string) {
    const params = new URLSearchParams(matiere ? { matiere } : undefined);
    const suivant = { ...valeurs, [cle]: valeur };
    for (const [k, v] of Object.entries(suivant)) if (v) params.set(k, v);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-muted">{t("chapitre")}</span>
        <select value={valeurs.chapitre} onChange={(e) => changer("chapitre", e.target.value)} className={select}>
          <option value="">{t("tous")}</option>
          {matiere
            ? options(chapitres)
            : MATIERES.map((m) => {
                const liste = chapitres.filter((c) => matiereDe(c) === m.code);
                return (
                  liste.length > 0 && (
                    <optgroup key={m.code} label={m[langue]}>
                      {options(liste)}
                    </optgroup>
                  )
                );
              })}
          <option value="aucun">{t("sansChapitre")}</option>
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-muted">{t("difficulte")}</span>
        <select value={valeurs.difficulte} onChange={(e) => changer("difficulte", e.target.value)} className={select}>
          <option value="">{t("toutes")}</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-muted">{t("statut")}</span>
        <select value={valeurs.statut} onChange={(e) => changer("statut", e.target.value)} className={select}>
          <option value="">{t("tous")}</option>
          {STATUTS.map((s) => (
            <option key={s} value={s}>
              {ts(s)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
