"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { enregistrerExercice, supprimerExercice, type EtatEnregistrement } from "@/app/actions/exercices";
import { FeuilleA4 } from "@/components/FeuilleA4";
import { RenduMath } from "@/components/RenduMath";
import { boutonPrincipal, boutonSecondaire, carte, Message } from "@/components/ui";
import { directionOf } from "@/i18n/config";
import type { Chapitre, ExerciceEdition } from "@/lib/types";

type Onglet = "enonce" | "solution" | "bilan";

const champ =
  "w-full rounded-xl border border-border bg-bg px-3 py-2 text-text outline-none focus:border-accent";
// unicode-bidi: plaintext : chaque ligne prend le sens de son premier caractère (arabe ou formule)
const zoneTexte = `${champ} min-h-40 text-sm leading-relaxed [unicode-bidi:plaintext]`;

export function EditeurExercice({ initial, chapitres }: { initial: ExerciceEdition; chapitres: Chapitre[] }) {
  const t = useTranslations("Editeur");
  const router = useRouter();
  const [ex, setEx] = useState<ExerciceEdition>(initial);
  const [onglet, setOnglet] = useState<Onglet>("enonce");
  const [vueMobile, setVueMobile] = useState<"ecrire" | "apercu">("ecrire");
  const [etat, setEtat] = useState<EtatEnregistrement>({ erreur: null });
  const [enCours, startTransition] = useTransition();

  const maj = <K extends keyof ExerciceEdition>(cle: K, valeur: ExerciceEdition[K]) => {
    setEx((e) => ({ ...e, [cle]: valeur }));
    setEtat({ erreur: null });
  };
  const dir = directionOf(ex.langue);
  const nomChapitre = chapitres.find((c) => c.id === ex.chapitre_id)?.nom;

  function enregistrer() {
    startTransition(async () => {
      const resultat = await enregistrerExercice(ex);
      setEtat(resultat);
      if (resultat.ok && resultat.id && !ex.id) {
        setEx((e) => ({ ...e, id: resultat.id }));
        router.replace(`/admin/exercices/${resultat.id}`);
      }
    });
  }

  const formulaire = (
    <div className="flex flex-col gap-5">
      <section className={`${carte} flex flex-col gap-4`}>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">{t("titre")}</span>
          <input
            value={ex.titre}
            onChange={(e) => maj("titre", e.target.value)}
            dir={dir}
            className={`${champ} min-h-11`}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">{t("chapitre")}</span>
            <select
              value={ex.chapitre_id ?? ""}
              onChange={(e) => maj("chapitre_id", e.target.value || null)}
              className={`${champ} min-h-11`}
            >
              <option value="">{t("sansChapitre")}</option>
              {chapitres.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nom}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">{t("difficulte")}</span>
            <select
              value={ex.difficulte}
              onChange={(e) => maj("difficulte", Number(e.target.value))}
              className={`${champ} min-h-11`}
            >
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">{t("langue")}</span>
            <select
              value={ex.langue}
              onChange={(e) => maj("langue", e.target.value as ExerciceEdition["langue"])}
              className={`${champ} min-h-11`}
            >
              <option value="fr">Français</option>
              <option value="ar">العربية</option>
            </select>
          </label>
        </div>
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={ex.publie}
            onChange={(e) => maj("publie", e.target.checked)}
            className="size-5 accent-[var(--accent)]"
          />
          <span>{t("publie")}</span>
        </label>
      </section>

      <section className={`${carte} flex flex-col gap-4`}>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">{t("enonce")}</span>
          <textarea
            value={ex.enonce}
            onChange={(e) => maj("enonce", e.target.value)}
            onFocus={() => setOnglet("enonce")}
            dir={dir}
            rows={10}
            className={zoneTexte}
            placeholder={t("aideFormules")}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">{t("solution")}</span>
          <textarea
            value={ex.solution}
            onChange={(e) => maj("solution", e.target.value)}
            onFocus={() => setOnglet("solution")}
            dir={dir}
            rows={10}
            className={zoneTexte}
          />
        </label>
        <p className="text-xs text-muted">{t("aideFormules")}</p>
      </section>

      <ListeEditable
        titre={t("indices")}
        ajouter={t("ajouterIndice")}
        retirer={t("retirer")}
        elements={ex.indices}
        dir={dir}
        onChange={(l) => maj("indices", l)}
        onFocus={() => setOnglet("bilan")}
      />
      <ListeEditable
        titre={t("pointsCles")}
        ajouter={t("ajouterPoint")}
        retirer={t("retirer")}
        elements={ex.points_cles}
        dir={dir}
        onChange={(l) => maj("points_cles", l)}
        onFocus={() => setOnglet("bilan")}
      />
    </div>
  );

  const apercu = (
    <div className="flex flex-col gap-3">
      <div role="tablist" className="inline-flex self-start rounded-xl border border-border bg-card p-1">
        {(["enonce", "solution", "bilan"] as const).map((o) => (
          <button
            key={o}
            role="tab"
            type="button"
            aria-selected={onglet === o}
            onClick={() => setOnglet(o)}
            className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${
              onglet === o ? "bg-accent text-on-accent" : "hover:text-accent"
            }`}
          >
            {t(`onglet_${o}`)}
          </button>
        ))}
      </div>
      <FeuilleA4
        enTete={
          <div lang={ex.langue} dir={dir} className="flex justify-between gap-4 text-sm">
            <span>
              {nomChapitre ?? ""} {nomChapitre ? "·" : ""} {ex.difficulte}/5
            </span>
            <span className="font-semibold">{ex.titre}</span>
          </div>
        }
      >
        {onglet === "enonce" && <RenduMath contenu={ex.enonce || "…"} langue={ex.langue} />}
        {onglet === "solution" && <RenduMath contenu={ex.solution || "…"} langue={ex.langue} />}
        {onglet === "bilan" && (
          <div className="flex flex-col gap-6">
            <BlocListe titre={t("indices")} elements={ex.indices} langue={ex.langue} />
            <BlocListe titre={t("pointsCles")} elements={ex.points_cles} langue={ex.langue} />
          </div>
        )}
      </FeuilleA4>
    </div>
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Barre d'actions */}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={enregistrer} disabled={enCours} className={boutonPrincipal}>
          {enCours ? t("enregistrement") : t("enregistrer")}
        </button>
        {ex.id && (
          <form
            action={supprimerExercice}
            onSubmit={(e) => {
              if (!window.confirm(t("confirmerSuppression"))) e.preventDefault();
            }}
          >
            <input type="hidden" name="id" value={ex.id} />
            <button type="submit" className={`${boutonSecondaire} text-danger`}>
              {t("supprimer")}
            </button>
          </form>
        )}
        {/* Bascule écrire / aperçu sur téléphone */}
        <div className="inline-flex rounded-xl border border-border bg-card p-1 lg:hidden">
          {(["ecrire", "apercu"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={vueMobile === v}
              onClick={() => setVueMobile(v)}
              className={`min-h-9 rounded-lg px-3 text-sm font-semibold ${
                vueMobile === v ? "bg-accent text-on-accent" : ""
              }`}
            >
              {t(v)}
            </button>
          ))}
        </div>
        {etat.erreur && <Message type="erreur">{t(`erreur_${etat.erreur}`)}</Message>}
        {etat.ok && <Message type="succes">{t("enregistre")}</Message>}
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className={vueMobile === "ecrire" ? "" : "hidden lg:block"}>{formulaire}</div>
        <div className={`lg:sticky lg:top-4 ${vueMobile === "apercu" ? "" : "hidden lg:block"}`}>{apercu}</div>
      </div>
    </div>
  );
}

function ListeEditable({
  titre,
  ajouter,
  retirer,
  elements,
  dir,
  onChange,
  onFocus,
}: {
  titre: string;
  ajouter: string;
  retirer: string;
  elements: string[];
  dir: "ltr" | "rtl";
  onChange: (l: string[]) => void;
  onFocus: () => void;
}) {
  return (
    <section className={`${carte} flex flex-col gap-3`}>
      <h2 className="text-sm font-medium">{titre}</h2>
      {elements.map((valeur, i) => (
        <div key={i} className="flex gap-2">
          <span className="pt-2 text-sm text-muted">{i + 1}.</span>
          <textarea
            value={valeur}
            onChange={(e) => onChange(elements.map((x, k) => (k === i ? e.target.value : x)))}
            onFocus={onFocus}
            dir={dir}
            rows={2}
            className={`${champ} text-sm [unicode-bidi:plaintext]`}
          />
          <button
            type="button"
            onClick={() => onChange(elements.filter((_, k) => k !== i))}
            className="min-h-11 shrink-0 rounded-xl border border-border px-3 text-sm hover:border-accent"
          >
            {retirer}
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...elements, ""])} className={`${boutonSecondaire} self-start`}>
        {ajouter}
      </button>
    </section>
  );
}

function BlocListe({ titre, elements, langue }: { titre: string; elements: string[]; langue: ExerciceEdition["langue"] }) {
  const remplis = elements.filter((x) => x.trim());
  return (
    <div>
      <h3 className="mb-2 font-bold">{titre}</h3>
      {remplis.length === 0 ? (
        <p className="text-sm opacity-60">—</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {remplis.map((x, i) => (
            <li key={i}>
              <RenduMath contenu={`**${i + 1}.** ${x}`} langue={langue} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
