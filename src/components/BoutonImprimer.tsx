"use client";

import { useTranslations } from "next-intl";
import { boutonSecondaire } from "./ui";

// Ouvre la fenêtre d'impression du navigateur (on peut y choisir « Enregistrer en PDF »)
export function BoutonImprimer() {
  const t = useTranslations("Commun");
  return (
    <button type="button" onClick={() => window.print()} className={`${boutonSecondaire} no-print`}>
      {t("imprimer")}
    </button>
  );
}
