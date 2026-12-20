"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useRef } from "react";
import { changerMotDePasse, creerEleve, type EtatCompte } from "@/app/actions/comptes";
import { boutonPrincipal, boutonSecondaire, Champ, Message } from "@/components/ui";

const etatInitial: EtatCompte = { erreur: null, succes: false };

export function FormulaireNouvelEleve() {
  const t = useTranslations("Comptes");
  const tc = useTranslations("Connexion");
  const [etat, action, enCours] = useActionState(creerEleve, etatInitial);
  const form = useRef<HTMLFormElement>(null);

  // Vide le formulaire après une création réussie
  useEffect(() => {
    if (etat.succes) form.current?.reset();
  }, [etat]);

  return (
    <form ref={form} action={action} className="flex flex-col gap-4">
      {etat.erreur && <Message type="erreur">{t(`erreur_${etat.erreur}`)}</Message>}
      {etat.succes && <Message type="succes">{t("eleveCree")}</Message>}
      <Champ label={t("nom")} name="nom" required />
      <Champ label={tc("email")} name="email" type="email" required dir="ltr" autoComplete="off" />
      <Champ
        label={t("motDePasse")}
        name="password"
        type="password"
        required
        minLength={8}
        dir="ltr"
        autoComplete="new-password"
      />
      <button type="submit" disabled={enCours} className={boutonPrincipal}>
        {enCours ? tc("enCours") : t("creer")}
      </button>
    </form>
  );
}

export function FormulaireMotDePasse({ id }: { id: string }) {
  const t = useTranslations("Comptes");
  const tc = useTranslations("Connexion");
  const [etat, action, enCours] = useActionState(changerMotDePasse, etatInitial);

  return (
    <form action={action} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <input type="hidden" name="id" value={id} />
      <div className="flex-1">
        <Champ
          label={t("nouveauMotDePasse")}
          name="password"
          type="password"
          required
          minLength={8}
          dir="ltr"
          autoComplete="new-password"
        />
      </div>
      <button type="submit" disabled={enCours} className={boutonSecondaire}>
        {enCours ? tc("enCours") : t("changer")}
      </button>
      {etat.erreur && <Message type="erreur">{t(`erreur_${etat.erreur}`)}</Message>}
      {etat.succes && <Message type="succes">{t("motDePasseChange")}</Message>}
    </form>
  );
}
