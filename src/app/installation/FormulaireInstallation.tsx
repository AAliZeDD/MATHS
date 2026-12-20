"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { creerAdmin, type EtatInstallation } from "@/app/actions/installation";
import { boutonPrincipal, Champ, Message } from "@/components/ui";

export function FormulaireInstallation() {
  const t = useTranslations("Installation");
  const tc = useTranslations("Connexion");
  const [etat, action, enCours] = useActionState(creerAdmin, { erreur: null } as EtatInstallation);

  return (
    <form action={action} className="flex flex-col gap-4">
      {etat.erreur && <Message type="erreur">{t(`erreur_${etat.erreur}`)}</Message>}
      <Champ label={t("nom")} name="nom" required autoComplete="name" />
      <Champ label={tc("email")} name="email" type="email" required autoComplete="email" dir="ltr" />
      <Champ
        label={t("motDePasse")}
        name="password"
        type="password"
        required
        minLength={8}
        autoComplete="new-password"
        dir="ltr"
      />
      <button type="submit" disabled={enCours} className={boutonPrincipal}>
        {enCours ? tc("enCours") : t("creer")}
      </button>
    </form>
  );
}
