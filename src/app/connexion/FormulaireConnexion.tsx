"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { connexion, type EtatConnexion } from "@/app/actions/auth";
import { boutonPrincipal, Champ, Message } from "@/components/ui";

const etatInitial: EtatConnexion = { erreur: null, email: "" };

export function FormulaireConnexion({ suite }: { suite: string }) {
  const t = useTranslations("Connexion");
  const [etat, action, enCours] = useActionState(connexion, etatInitial);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="suite" value={suite} />
      {etat.erreur && <Message type="erreur">{t(`erreur_${etat.erreur}`)}</Message>}
      <Champ
        label={t("email")}
        name="email"
        type="email"
        autoComplete="email"
        required
        dir="ltr"
        defaultValue={etat.email}
      />
      <Champ
        label={t("motDePasse")}
        name="password"
        type="password"
        autoComplete="current-password"
        required
        dir="ltr"
      />
      <button type="submit" disabled={enCours} className={boutonPrincipal}>
        {enCours ? t("enCours") : t("seConnecter")}
      </button>
    </form>
  );
}
