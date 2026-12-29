"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { champSuivi } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { MATIERE_PAR_DEFAUT, MATIERES, matiereDe } from "@/lib/matieres";
import type { Chapitre } from "@/lib/types";

// Matière d'un examen, puis ses chapitres au programme
export function MatiereEtChapitres({ chapitres }: { chapitres: Chapitre[] }) {
  const t = useTranslations("Examens");
  const langue = useLocale() as Locale;
  const [matiere, setMatiere] = useState<string>(MATIERE_PAR_DEFAUT);
  const siens = chapitres.filter((c) => matiereDe(c) === matiere);
  return (
    <>
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">{t("matiere")}</span>
        <select name="matiere" value={matiere} onChange={(e) => setMatiere(e.target.value)} className={champSuivi}>
          {MATIERES.map((m) => (
            <option key={m.code} value={m.code}>
              {m[langue]}
            </option>
          ))}
        </select>
      </label>
      {siens.length > 0 && (
        <fieldset className="order-last flex flex-col gap-1 sm:col-span-full">
          <legend className="text-sm font-medium">{t("chapitres")}</legend>
          {siens.map((c) => (
            <label key={c.id} className="flex min-h-11 items-center gap-3">
              <input type="checkbox" name="chapitres" value={c.id} className="size-5 accent-[var(--accent)]" />
              <bdi>{c.nom}</bdi>
            </label>
          ))}
        </fieldset>
      )}
    </>
  );
}
