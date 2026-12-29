"use client";

import { useTranslations } from "next-intl";
import { useActionState, type ReactNode } from "react";
import type { EtatSuivi } from "@/app/actions/suivi";
import { boutonPrincipal, Message } from "@/components/ui";

// Formulaire d'ajout (objectif, examen) : champs, bouton, puis « ajouté » ou l'erreur
export function FormulaireSuivi({
  action,
  children,
}: {
  action: (etat: EtatSuivi | null, f: FormData) => Promise<EtatSuivi>;
  children: ReactNode;
}) {
  const t = useTranslations("TableauSuivi");
  const [etat, envoyer, enCours] = useActionState(action, null);
  return (
    <form action={envoyer} className="flex flex-col gap-4">
      {children}
      <button type="submit" disabled={enCours} className={`${boutonPrincipal} self-start`}>
        {t("ajouter")}
      </button>
      {etat && !enCours && <Message type={etat.ok ? "succes" : "erreur"}>{t(etat.ok ? "ajoute" : "echec")}</Message>}
    </form>
  );
}
