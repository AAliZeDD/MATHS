"use client";

import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  commencer,
  enregistrerBilan,
  enregistrerBrouillon,
  envoyerBrouillon,
  marquerSolutionVue,
} from "@/app/actions/tentatives";
import { FeuilleA4 } from "@/components/FeuilleA4";
import { PhotosBrouillon, type PhotoAffichee } from "@/components/PhotosBrouillon";
import { QrPhoto } from "@/components/QrPhoto";
import { boutonPrincipal, boutonSecondaire, carte, Message } from "@/components/ui";
import { EnTeteFeuille, RenduVersion } from "@/components/VersionExercice";
import type { TexteBilingue } from "@/lib/bilingue";
import type { Revision } from "@/lib/revision";
import { TYPES_ERREUR, type AutoEvaluation, type TypeErreur } from "@/lib/types";

export type Tentative = {
  id: string;
  numero: number;
  brouillon_texte: string;
  envoyee_at: string | null;
  solution_vue_at: string | null;
  auto_evaluation: AutoEvaluation | null;
  mon_erreur: string | null;
  type_erreur?: TypeErreur | null; // absent tant que la migration 5 n'est pas appliquée
};

export type DonneesFiche = {
  eleveId: string;
  exercice: { id: string; titre: TexteBilingue; enonce: TexteBilingue; enTete: string; calcul: boolean };
  tentative: Tentative | null;
  photos: PhotoAffichee[];
  indices: TexteBilingue[];
  solution: TexteBilingue | null;
  pointsCles: TexteBilingue[];
  revision: Revision | null;
  nbTentativesTerminees: number;
};

type Phase = "enonce" | "brouillon" | "correction" | "terminee";

function phaseDe(t: Tentative | null): Phase {
  if (!t) return "enonce";
  if (!t.envoyee_at) return "brouillon";
  if (!t.auto_evaluation) return "correction";
  return "terminee";
}

export function FicheExercice(props: DonneesFiche) {
  const t = useTranslations("Fiche");
  const phase = phaseDe(props.tentative);
  const etapeActive = { enonce: 0, brouillon: 1, correction: 2, terminee: 3 }[phase];

  return (
    <div className="flex flex-col gap-6">
      {/* Indicateur des 4 étapes */}
      <ol className="no-print grid grid-cols-4 gap-2" aria-label={t("etapes")}>
        {(["etape1", "etape2", "etape3", "etape4"] as const).map((cle, i) => (
          <li
            key={cle}
            aria-current={i === etapeActive ? "step" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-xl border px-2 text-center text-xs font-semibold sm:text-sm ${
              i === etapeActive
                ? "border-accent bg-accent text-on-accent"
                : i < etapeActive
                  ? "border-accent text-accent"
                  : "border-border text-muted"
            }`}
          >
            {i + 1}. {t(cle)}
          </li>
        ))}
      </ol>

      {phase === "enonce" && <PhaseEnonce {...props} />}
      {phase === "brouillon" && <PhaseBrouillon {...props} />}
      {phase === "correction" && <PhaseCorrection {...props} />}
      {phase === "terminee" && <PhaseTerminee {...props} />}
    </div>
  );
}

function Enonce({ exercice }: Pick<DonneesFiche, "exercice">) {
  return (
    <FeuilleA4 enTete={<EnTeteFeuille titre={exercice.titre} infos={exercice.enTete} />}>
      <RenduVersion texte={exercice.enonce} />
    </FeuilleA4>
  );
}

// Étape 1 : lire l'énoncé, puis commencer
function PhaseEnonce({ exercice, nbTentativesTerminees }: DonneesFiche) {
  const t = useTranslations("Fiche");
  const router = useRouter();
  const [enCours, start] = useTransition();
  return (
    <>
      <Enonce exercice={exercice} />
      <div className="no-print flex flex-wrap gap-3">
        <button
          type="button"
          disabled={enCours}
          onClick={() =>
            start(async () => {
              await commencer(exercice.id);
              router.refresh();
            })
          }
          className={boutonPrincipal}
        >
          {t("commencer")}
        </button>
        {nbTentativesTerminees > 0 && (
          <Link href={`/exercices/${exercice.id}/historique`} className={boutonSecondaire}>
            {t("historique")}
          </Link>
        )}
      </div>
    </>
  );
}

// Étape 2 : brouillon (énoncé à gauche, brouillon à droite sur ordinateur)
function PhaseBrouillon({ exercice, tentative, photos, eleveId }: DonneesFiche) {
  const t = useTranslations("Fiche");
  const router = useRouter();
  const [texte, setTexte] = useState(tentative!.brouillon_texte);
  const [sauve, setSauve] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, start] = useTransition();
  const dernier = useRef(texte);

  // Enregistrement automatique 1 s après la dernière frappe
  useEffect(() => {
    if (texte === dernier.current) return;
    const id = setTimeout(async () => {
      const r = await enregistrerBrouillon(tentative!.id, texte);
      if (r.ok) {
        dernier.current = texte;
        setSauve(true);
      }
    }, 1000);
    return () => clearTimeout(id);
  }, [texte, tentative]);

  function envoyer() {
    if (!texte.trim() && photos.length === 0) {
      setErreur(t("brouillonVide"));
      return;
    }
    if (!window.confirm(t("confirmerEnvoi"))) return;
    start(async () => {
      const r = await envoyerBrouillon(exercice.id, tentative!.id, texte);
      if (!r.ok) setErreur(r.erreur === "vide" ? t("brouillonVide") : t("erreur"));
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <div className="lg:sticky lg:top-4">
        <Enonce exercice={exercice} />
      </div>
      <section className={`${carte} flex flex-col gap-4`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{t("monBrouillon", { n: tentative!.numero })}</h2>
          <span className="text-xs text-muted" aria-live="polite">
            {sauve ? t("enregistreAuto") : t("modifie")}
          </span>
        </div>
        <textarea
          value={texte}
          onChange={(e) => {
            setTexte(e.target.value);
            setSauve(false);
            setErreur(null);
          }}
          rows={12}
          dir="auto"
          placeholder={t("placeholderBrouillon")}
          className="min-h-56 w-full rounded-xl border border-border bg-bg p-3 leading-relaxed text-text outline-none [unicode-bidi:plaintext] focus:border-accent"
        />
        <div>
          <h3 className="mb-2 text-sm font-medium">{t("photos")}</h3>
          <div className="flex flex-col gap-3">
            <PhotosBrouillon eleveId={eleveId} tentativeId={tentative!.id} photos={photos} modifiable />
            <QrPhoto tentativeId={tentative!.id} />
          </div>
        </div>
        {erreur && <Message type="erreur">{erreur}</Message>}
        <button type="button" disabled={enCours} onClick={envoyer} className={`${boutonPrincipal} min-h-14 text-lg`}>
          {t("envoyer")}
        </button>
        <p className="text-xs text-muted">{t("aideEnvoi")}</p>
      </section>
    </div>
  );
}

// Étapes 3 et 4 : indices, solution, puis bilan
function PhaseCorrection(props: DonneesFiche) {
  const { exercice, tentative, indices, solution } = props;
  const t = useTranslations("Fiche");
  const router = useRouter();
  const [nbIndices, setNbIndices] = useState(0);
  const [solutionVisible, setSolutionVisible] = useState(Boolean(tentative!.solution_vue_at));
  const [, start] = useTransition();

  function voirSolution() {
    setSolutionVisible(true);
    start(async () => {
      await marquerSolutionVue(exercice.id, tentative!.id);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <details className={carte}>
        <summary className="min-h-11 cursor-pointer content-center font-semibold">{t("revoirEnonce")}</summary>
        <div className="mt-4">
          <RenduVersion texte={exercice.enonce} />
        </div>
      </details>

      <BrouillonEnvoye {...props} />

      {indices.length > 0 && (
        <section className={`${carte} flex flex-col gap-4`}>
          <h2 className="text-lg font-semibold">{t("indices")}</h2>
          {indices.slice(0, nbIndices).map((indice, i) => (
            <div key={i} className="rounded-xl border border-border p-4">
              <p className="mb-2 text-sm font-semibold text-accent">{t("indiceN", { n: i + 1 })}</p>
              <RenduVersion texte={indice} />
            </div>
          ))}
          {nbIndices < indices.length && (
            <button type="button" onClick={() => setNbIndices((n) => n + 1)} className={`${boutonSecondaire} self-start`}>
              {t("voirIndice", { n: nbIndices + 1, total: indices.length })}
            </button>
          )}
        </section>
      )}

      <section className={`${carte} flex flex-col gap-4`}>
        <h2 className="text-lg font-semibold">{t("solution")}</h2>
        {solutionVisible ? (
          solution ? (
            <FeuilleA4>
              <RenduVersion texte={solution} />
            </FeuilleA4>
          ) : (
            <p className="text-muted">{t("pasDeSolution")}</p>
          )
        ) : (
          <button type="button" onClick={voirSolution} className={`${boutonSecondaire} self-start`}>
            {t("voirSolution")}
          </button>
        )}
      </section>

      <Bilan {...props} />
    </div>
  );
}

function BrouillonEnvoye({ tentative, photos, eleveId }: DonneesFiche) {
  const t = useTranslations("Fiche");
  return (
    <section className={`${carte} flex flex-col gap-3`}>
      <h2 className="text-lg font-semibold">{t("monBrouillon", { n: tentative!.numero })}</h2>
      {tentative!.brouillon_texte.trim() && (
        <p dir="auto" className="whitespace-pre-wrap leading-relaxed [unicode-bidi:plaintext]">
          {tentative!.brouillon_texte}
        </p>
      )}
      {photos.length > 0 && (
        <PhotosBrouillon eleveId={eleveId} tentativeId={tentative!.id} photos={photos} modifiable={false} />
      )}
    </section>
  );
}

function PointsCles({ pointsCles }: Pick<DonneesFiche, "pointsCles">) {
  const t = useTranslations("Fiche");
  if (pointsCles.length === 0) return null;
  return (
    <div className="rounded-xl border-2 border-accent p-4">
      <h3 className="mb-3 font-bold text-accent">{t("pointsCles")}</h3>
      <ol className="flex flex-col gap-3">
        {pointsCles.map((p, i) => (
          <li key={i}>
            <RenduVersion texte={p} numero={i + 1} />
          </li>
        ))}
      </ol>
    </div>
  );
}

// Étape 4 : bilan
function Bilan({ exercice, tentative, pointsCles }: DonneesFiche) {
  const t = useTranslations("Fiche");
  const router = useRouter();
  const [choix, setChoix] = useState<Tentative["auto_evaluation"]>(null);
  const [erreurTexte, setErreurTexte] = useState("");
  const [typeErreur, setTypeErreur] = useState<TypeErreur | null>(null);
  const demanderType = tentative!.type_erreur !== undefined && (choix === "moitie" || choix === "rate");
  const [message, setMessage] = useState<string | null>(null);
  const [enCours, start] = useTransition();

  return (
    <section className={`${carte} flex flex-col gap-5`}>
      <h2 className="text-lg font-semibold">{t("etape4")}</h2>
      <PointsCles pointsCles={pointsCles} />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">{t("autoEvaluation")}</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {(["reussi", "moitie", "rate"] as const).map((v) => (
            <label
              key={v}
              className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 px-3 text-center font-semibold ${
                choix === v ? "border-accent bg-accent text-on-accent" : "border-border hover:border-accent"
              }`}
            >
              <input
                type="radio"
                name="auto"
                value={v}
                checked={choix === v}
                onChange={() => setChoix(v)}
                className="sr-only"
              />
              {t(`eval_${v}`)}
            </label>
          ))}
        </div>
      </fieldset>

      {demanderType && (
        <fieldset>
          <legend className="mb-2 font-medium">{t("typeErreur")}</legend>
          <div className="flex flex-wrap gap-2">
            {TYPES_ERREUR.filter((v) => v !== "calcul" || exercice.calcul).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={typeErreur === v}
                onClick={() => setTypeErreur((actuel) => (actuel === v ? null : v))}
                className={`min-h-11 rounded-xl border-2 px-4 text-sm font-semibold ${
                  typeErreur === v ? "border-accent bg-accent text-on-accent" : "border-border hover:border-accent"
                }`}
              >
                {t(`erreur_${v}`)}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="font-medium">{t("monErreur")}</span>
        <textarea
          value={erreurTexte}
          onChange={(e) => setErreurTexte(e.target.value)}
          rows={3}
          dir="auto"
          placeholder={t("placeholderErreur")}
          className="w-full rounded-xl border border-border bg-bg p-3 text-text outline-none [unicode-bidi:plaintext] focus:border-accent"
        />
      </label>

      {message && <Message type="erreur">{message}</Message>}
      <button
        type="button"
        disabled={enCours}
        onClick={() => {
          if (!choix) {
            setMessage(t("choisirEvaluation"));
            return;
          }
          start(async () => {
            const r = await enregistrerBilan(
              exercice.id,
              tentative!.id,
              choix,
              erreurTexte,
              demanderType ? typeErreur : null,
            );
            if (!r.ok) setMessage(t("erreur"));
            router.refresh();
          });
        }}
        className={`${boutonPrincipal} self-start`}
      >
        {t("terminer")}
      </button>
    </section>
  );
}

// Exercice terminé : résumé, points clés, refaire
function PhaseTerminee(props: DonneesFiche) {
  const { exercice, tentative, solution, revision } = props;
  const t = useTranslations("Fiche");
  const format = useFormatter();
  const router = useRouter();
  const [enCours, start] = useTransition();

  return (
    <div className="flex flex-col gap-6">
      <section className={`${carte} flex flex-col gap-4`}>
        <h2 className="text-lg font-semibold">{t("resultat", { n: tentative!.numero })}</h2>
        <p className="text-lg font-semibold text-accent">
          {t(`eval_${tentative!.auto_evaluation!}`)}
          {tentative!.type_erreur && ` · ${t(`erreur_${tentative!.type_erreur}`)}`}
        </p>
        {revision && (
          <p className="rounded-xl border border-accent p-3 font-medium">
            {revision.due
              ? t("aRefaireMaintenant")
              : t("reviendra", {
                  date: format.dateTime(new Date(`${revision.le}T12:00:00Z`), {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  }),
                })}
          </p>
        )}
        {tentative!.mon_erreur && (
          <div>
            <p className="text-sm font-medium text-muted">{t("monErreur")}</p>
            <p dir="auto" className="whitespace-pre-wrap [unicode-bidi:plaintext]">
              {tentative!.mon_erreur}
            </p>
          </div>
        )}
        {!revision?.due && <PointsCles pointsCles={props.pointsCles} />}
        <div className="no-print flex flex-wrap gap-3">
          <button
            type="button"
            disabled={enCours}
            onClick={() =>
              start(async () => {
                await commencer(exercice.id);
                router.refresh();
              })
            }
            className={boutonPrincipal}
          >
            {t("refaire")}
          </button>
          <Link href={`/exercices/${exercice.id}/historique`} className={boutonSecondaire}>
            {t("historique")}
          </Link>
        </div>
      </section>

      <Enonce exercice={exercice} />
      {revision?.due ? (
        // C'est le moment de le refaire : la correction reste repliée pour essayer d'abord
        <details className={`${carte} no-print`}>
          <summary className="min-h-11 cursor-pointer content-center font-semibold">{t("revoirCorrection")}</summary>
          <div className="mt-4 flex flex-col gap-4">
            <PointsCles pointsCles={props.pointsCles} />
            {solution && <RenduVersion texte={solution} />}
          </div>
        </details>
      ) : (
        solution && (
          <FeuilleA4>
            <h2 className="mb-4 font-bold">{t("solution")}</h2>
            <RenduVersion texte={solution} />
          </FeuilleA4>
        )
      )}
    </div>
  );
}
