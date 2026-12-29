"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useOptimistic, useState, useTransition } from "react";
import { cocherObjectif } from "@/app/actions/suivi";

// Une case par exercice (ou leçon) demandé. Toucher la dernière case cochée la décoche.
export function CasesObjectif({
  id,
  nom,
  nombre,
  faits,
  modifiable,
}: {
  id: string;
  nom: string;
  nombre: number;
  faits: number;
  modifiable: boolean;
}) {
  const t = useTranslations("Planning");
  const [affiches, setAffiches] = useOptimistic(faits);
  const [enCours, lancer] = useTransition();
  const [echec, setEchec] = useState(false);

  function cocher(n: number) {
    lancer(async () => {
      setAffiches(n);
      const { ok } = await cocherObjectif(id, n).catch(() => ({ ok: false }));
      setEchec(!ok);
    });
  }

  const forme = (coche: boolean, taille: string) =>
    `flex ${taille} items-center justify-center rounded-lg border-2 ${coche ? "border-accent bg-accent text-on-accent" : "border-border"}`;
  return (
    <div className="flex flex-col gap-1">
      <div role="group" aria-label={nom} className="flex flex-wrap items-center gap-1.5">
        {Array.from({ length: nombre }, (_, i) => {
          const coche = i < affiches;
          const contenu = coche && <Check className={modifiable ? "size-6" : "size-4"} aria-hidden="true" />;
          return modifiable ? (
            <button
              key={i}
              type="button"
              disabled={enCours}
              aria-pressed={coche}
              aria-label={t("case", { n: i + 1, total: nombre })}
              onClick={() => cocher(i + 1 === affiches ? i : i + 1)}
              className={`${forme(coche, "size-11")} hover:border-accent`}
            >
              {contenu}
            </button>
          ) : (
            <span key={i} className={forme(coche, "size-6")}>
              {contenu}
            </span>
          );
        })}
        <span className="ms-1 text-sm text-muted">
          {affiches} / {nombre}
        </span>
      </div>
      {echec && (
        <p role="alert" className="text-sm text-danger">
          {t("echec")}
        </p>
      )}
    </div>
  );
}
