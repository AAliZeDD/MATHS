"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useDeferredValue, useMemo, useState, useTransition } from "react";
import { importerExercices, type EtatImport } from "@/app/actions/exercices";
import { FeuilleA4 } from "@/components/FeuilleA4";
import { RenduMath } from "@/components/RenduMath";
import { boutonPrincipal, boutonSecondaire, carte, Message } from "@/components/ui";
import { directionOf, type Locale } from "@/i18n/config";
import { autreLangue } from "@/lib/bilingue";
import {
  CONSIGNE_IMPORT,
  lireImport,
  MODELE_IMPORT,
  rangerImport,
  type ExerciceImporte,
} from "@/lib/importExercice";
import { MATIERE_PAR_DEFAUT, nomMatiere, type CodeMatiere } from "@/lib/matieres";
import type { Chapitre, TextesExercice } from "@/lib/types";

export function ImportRapide({
  chapitres,
  titres,
  traductionPossible,
  matieresPossibles,
  rubriquesPossibles,
}: {
  chapitres: Chapitre[];
  titres: string[];
  traductionPossible: boolean;
  matieresPossibles: boolean;
  rubriquesPossibles: boolean;
}) {
  const t = useTranslations("Import");
  const [texte, setTexte] = useState("");
  const [publie, setPublie] = useState(false);
  const [copie, setCopie] = useState<"ok" | "echec" | null>(null);
  const [etat, setEtat] = useState<EtatImport | null>(null);
  const [enCours, start] = useTransition();

  // L'aperçu suit la frappe sans la ralentir
  const texteLu = useDeferredValue(texte);
  const { exercices, erreurs } = useMemo(
    () => (texteLu.trim() ? lireImport(texteLu) : { exercices: [], erreurs: [] }),
    [texteLu],
  );
  const bloqueParMigration =
    (!rubriquesPossibles && exercices.some((e) => e.type !== "exercice")) ||
    (!traductionPossible && exercices.some((e) => e.traduction)) ||
    (!matieresPossibles && exercices.some((e) => rangerImport(e, chapitres).matiere !== MATIERE_PAR_DEFAUT));
  const pret = exercices.length > 0 && erreurs.length === 0 && !bloqueParMigration && texte === texteLu;

  async function copier() {
    try {
      await navigator.clipboard.writeText(CONSIGNE_IMPORT);
      setCopie("ok");
    } catch {
      setCopie("echec");
    }
  }

  function importer() {
    start(async () => {
      const resultat = await importerExercices(texte, publie);
      setEtat(resultat);
      // Tout est passé : on vide la zone pour ne pas importer deux fois
      if (!resultat.erreur && resultat.lignes.every((l) => l.id)) setTexte("");
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <div className="flex flex-col gap-5">
        <section className={`${carte} flex flex-col gap-3`}>
          <p>{t("aide")}</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={copier} className={boutonSecondaire}>
              {t("copierConsigne")}
            </button>
            {copie === "ok" && <Message type="succes">{t("copiee")}</Message>}
            {copie === "echec" && <Message type="erreur">{t("copieImpossible")}</Message>}
          </div>
          <details>
            <summary className="min-h-11 cursor-pointer content-center text-sm font-medium">{t("voirModele")}</summary>
            <pre
              dir="ltr"
              className="mt-2 max-h-96 overflow-auto rounded-xl border border-border bg-bg p-3 text-xs leading-relaxed whitespace-pre-wrap [unicode-bidi:plaintext]"
            >
              {MODELE_IMPORT}
            </pre>
          </details>
        </section>

        {etat && (
          <section className={`${carte} flex flex-col gap-3`} aria-live="polite">
            <h2 className="font-semibold">{t("resultat")}</h2>
            {etat.erreur && <Message type="erreur">{t(`erreur_${etat.erreur}`)}</Message>}
            <ul className="flex flex-col gap-2">
              {etat.lignes.map((l, i) => (
                <li key={i} className="flex flex-wrap items-center gap-2">
                  {l.id ? (
                    <Link href={`/admin/${l.type === "lecon" ? "lecons" : "exercices"}/${l.id}`} className="font-semibold text-accent underline">
                      <bdi>{l.titre}</bdi>
                    </Link>
                  ) : (
                    <bdi className="font-semibold">{l.titre}</bdi>
                  )}
                  <span className={`text-sm ${l.id ? "text-muted" : "text-danger"}`}>
                    {l.id ? t("importe") : l.erreur === "migration" ? t("migration") : t("echec")}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className={`${carte} flex flex-col gap-4`}>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">{t("coller")}</span>
            <textarea
              value={texte}
              onChange={(e) => {
                setTexte(e.target.value);
                setEtat(null);
              }}
              dir="ltr"
              rows={16}
              spellCheck={false}
              className="min-h-64 w-full rounded-xl border border-border bg-bg p-3 text-sm leading-relaxed text-text outline-none [unicode-bidi:plaintext] focus:border-accent"
            />
          </label>
          {erreurs.length > 0 && (
            <ul role="alert" className="flex flex-col gap-2">
              {erreurs.slice(0, 8).map((e, i) => (
                <li key={i} className="rounded-xl border border-danger/50 px-3 py-2 text-sm text-danger">
                  <strong>{t("ligne", { n: e.ligne })}</strong> · {t(`pb_${e.code}`, { detail: e.detail })}
                </li>
              ))}
            </ul>
          )}
          {bloqueParMigration && <Message type="erreur">{t("migration")}</Message>}
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              checked={publie}
              onChange={(e) => setPublie(e.target.checked)}
              className="size-5 accent-[var(--accent)]"
            />
            <span>{t("publier")}</span>
          </label>
          <button
            type="button"
            onClick={importer}
            disabled={!pret || enCours}
            className={`${boutonPrincipal} self-start`}
          >
            {enCours ? t("enCours") : t("importer", { n: erreurs.length > 0 ? 0 : exercices.length })}
          </button>
        </section>
      </div>

      <div className="flex flex-col gap-6">
        {exercices.map((ex, i) => (
          <ApercuImport
            key={i}
            exercice={ex}
            matiere={rangerImport(ex, chapitres).matiere}
            nouveauChapitre={!rangerImport(ex, chapitres).chapitre}
            dejaExistant={titres.includes(ex.original.titre)}
          />
        ))}
      </div>
    </div>
  );
}

function ApercuImport({
  exercice,
  matiere,
  nouveauChapitre,
  dejaExistant,
}: {
  exercice: ExerciceImporte;
  matiere: CodeMatiere;
  nouveauChapitre: boolean;
  dejaExistant: boolean;
}) {
  const t = useTranslations("Import");
  const langue = useLocale() as Locale;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-semibold">
        {t(`type_${exercice.type}`)} · <bdi>{exercice.original.titre}</bdi>
      </h2>
      <p className="text-sm text-muted">
        {nomMatiere(matiere, langue)} · <bdi>{exercice.chapitre || t("sansChapitre")}</bdi>
        {exercice.chapitre && nouveauChapitre && ` (${t("nouveauChapitre")})`}
        {exercice.type !== "lecon" && ` · ${exercice.difficulte}/5`}
      </p>
      {dejaExistant && <Message type="erreur">{t("dejaExistant")}</Message>}
      <ApercuTextes textes={exercice.original} langue={exercice.langue} />
      {exercice.traduction && <ApercuTextes textes={exercice.traduction} langue={autreLangue(exercice.langue)} />}
    </section>
  );
}

function ApercuTextes({ textes, langue }: { textes: TextesExercice; langue: Locale }) {
  const t = useTranslations("Fiche");
  const parties = [
    [t("solution"), textes.solution ? [textes.solution] : []],
    [t("indices"), textes.indices],
    [t("pointsCles"), textes.points_cles],
  ] as const;
  return (
    <FeuilleA4
      enTete={
        <div lang={langue} dir={directionOf(langue)} className="font-semibold">
          {textes.titre}
        </div>
      }
    >
      <RenduMath contenu={textes.enonce} langue={langue} />
      {parties.map(
        ([titre, contenus]) =>
          contenus.length > 0 && (
            <div key={titre} className="mt-6">
              <h3 className="mb-2 font-bold">{titre}</h3>
              {contenus.map((c, i) => (
                <RenduMath key={i} contenu={contenus.length > 1 ? `**${i + 1}.** ${c}` : c} langue={langue} />
              ))}
            </div>
          ),
      )}
    </FeuilleA4>
  );
}
