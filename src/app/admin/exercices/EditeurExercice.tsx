"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { enregistrerExercice, supprimerExercice, type EtatEnregistrement } from "@/app/actions/exercices";
import { FeuilleA4 } from "@/components/FeuilleA4";
import { RenduMath } from "@/components/RenduMath";
import { boutonPrincipal, boutonSecondaire, carte, Message } from "@/components/ui";
import { directionOf, type Locale } from "@/i18n/config";
import { autreLangue } from "@/lib/bilingue";
import { lireImport } from "@/lib/importExercice";
import { MATIERES, matiereDe, nomLangue, nomMatiere, type CodeMatiere } from "@/lib/matieres";
import type { Chapitre, ExerciceEdition, TextesExercice } from "@/lib/types";

type VersionEditee = "originale" | "traduction";
type Onglet = "enonce" | "solution" | "bilan";

const champ =
  "w-full rounded-xl border border-border bg-bg px-3 py-2 text-text outline-none focus:border-accent";
// unicode-bidi: plaintext : chaque ligne prend le sens de son premier caractère (arabe ou formule)
const zoneTexte = `${champ} min-h-40 text-sm leading-relaxed [unicode-bidi:plaintext]`;

export function EditeurExercice({ initial, chapitres }: { initial: ExerciceEdition; chapitres: Chapitre[] }) {
  const t = useTranslations("Editeur");
  const interfaceLangue = useLocale() as Locale;
  const router = useRouter();
  const [ex, setEx] = useState<ExerciceEdition>(initial);
  const [version, setVersion] = useState<VersionEditee>("originale");
  const [onglet, setOnglet] = useState<Onglet>("enonce");
  const [vueMobile, setVueMobile] = useState<"ecrire" | "apercu">("ecrire");
  const [etat, setEtat] = useState<EtatEnregistrement>({ erreur: null });
  const [enCours, startTransition] = useTransition();

  const maj = <K extends keyof ExerciceEdition>(cle: K, valeur: ExerciceEdition[K]) => {
    setEx((e) => ({ ...e, [cle]: valeur }));
    setEtat({ erreur: null });
  };

  // Textes de la version affichée : l'originale, ou la traduction dans l'autre langue
  const enTraduction = version === "traduction";
  const langue = enTraduction ? autreLangue(ex.langue) : ex.langue;
  const textes: TextesExercice = enTraduction ? ex.traduction : ex;
  const majTexte = (cle: "titre" | "enonce" | "solution", valeur: string) =>
    enTraduction ? maj("traduction", { ...ex.traduction, [cle]: valeur }) : maj(cle, valeur);
  const dir = directionOf(langue);
  const nomChapitre = chapitres.find((c) => c.id === ex.chapitre_id)?.nom;

  function enregistrer() {
    startTransition(async () => {
      const resultat = await enregistrerExercice(ex);
      setEtat(resultat);
      if (resultat.ok && resultat.id && !ex.id) {
        setEx((e) => ({ ...e, id: resultat.id }));
        router.replace(`/admin/exercices/${resultat.id}`);
      } else if (resultat.id && !ex.id) {
        // Enregistré en partie : on garde l'id pour que « Enregistrer » complète le même exercice
        setEx((e) => ({ ...e, id: resultat.id }));
      }
    });
  }

  // Indices ou points clés. Dans la traduction, une case par élément d'origine : ils restent alignés.
  const liste = (cle: "indices" | "points_cles", titre: string, ajouter: string) =>
    enTraduction ? (
      <ListeTraduite
        titre={titre}
        vide={t("aucunElement")}
        originaux={ex[cle]}
        elements={ex.traduction[cle]}
        dirOriginal={directionOf(ex.langue)}
        dir={dir}
        onChange={(l) => maj("traduction", { ...ex.traduction, [cle]: l })}
        onFocus={() => setOnglet("bilan")}
      />
    ) : (
      <ListeEditable
        titre={titre}
        ajouter={ajouter}
        retirer={t("retirer")}
        elements={ex[cle]}
        dir={dir}
        onChange={(l) => maj(cle, l)}
        onAjouter={() => maj(cle, [...ex[cle], ""])}
        onRetirer={(i) => {
          // Retire aussi la traduction du même rang
          const traduits = ex[cle].map((_, k) => ex.traduction[cle][k] ?? "");
          maj(cle, ex[cle].filter((_, k) => k !== i));
          maj("traduction", { ...ex.traduction, [cle]: traduits.filter((_, k) => k !== i) });
        }}
        onFocus={() => setOnglet("bilan")}
      />
    );

  const formulaire = (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div role="group" className="inline-flex self-start rounded-xl border border-border bg-card p-1">
          {(["originale", "traduction"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={version === v}
              onClick={() => setVersion(v)}
              className={`min-h-11 rounded-lg px-3 text-sm font-semibold ${
                version === v ? "bg-accent text-on-accent" : "hover:text-accent"
              }`}
            >
              {v === "originale" ? t("versionOriginale") : t("versionTraduite")} ·{" "}
              <bdi>{nomLangue(v === "originale" ? ex.langue : autreLangue(ex.langue), ex.matiere)}</bdi>
            </button>
          ))}
        </div>
        {enTraduction && <p className="text-sm text-muted">{t("aideTraduction")}</p>}
      </div>
      {enTraduction && (
        <CollerTraduction exercice={ex} onRemplir={(traduction) => maj("traduction", traduction)} />
      )}
      <section className={`${carte} flex flex-col gap-4`}>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">{t("titre")}</span>
          <input
            value={textes.titre}
            onChange={(e) => majTexte("titre", e.target.value)}
            dir={dir}
            className={`${champ} min-h-11`}
          />
        </label>
        {!enTraduction && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">{t("type")}</span>
                <select
                  value={ex.type}
                  onChange={(e) => maj("type", e.target.value as ExerciceEdition["type"])}
                  className={`${champ} min-h-11`}
                >
                  <option value="exercice">{t("type_exercice")}</option>
                  <option value="sujet">{t("type_sujet")}</option>
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">{t("matiere")}</span>
                <select
                  value={ex.matiere}
                  onChange={(e) => {
                    maj("matiere", e.target.value as CodeMatiere);
                    maj("chapitre_id", null); // les chapitres sont propres à chaque matière
                  }}
                  className={`${champ} min-h-11`}
                >
                  {MATIERES.map((m) => (
                    <option key={m.code} value={m.code}>
                      {m[interfaceLangue]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">{t("chapitre")}</span>
                <select
                  value={ex.chapitre_id ?? ""}
                  onChange={(e) => maj("chapitre_id", e.target.value || null)}
                  className={`${champ} min-h-11`}
                >
                  <option value="">{t("sansChapitre")}</option>
                  {chapitres
                    .filter((c) => matiereDe(c) === ex.matiere)
                    .map((c) => (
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
                  <option value="fr">{nomLangue("fr", ex.matiere)}</option>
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
          </>
        )}
      </section>

      <section className={`${carte} flex flex-col gap-4`}>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">{t("enonce")}</span>
          <textarea
            value={textes.enonce}
            onChange={(e) => majTexte("enonce", e.target.value)}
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
            value={textes.solution}
            onChange={(e) => majTexte("solution", e.target.value)}
            onFocus={() => setOnglet("solution")}
            dir={dir}
            rows={10}
            className={zoneTexte}
          />
        </label>
        <p className="text-xs text-muted">{t("aideFormules")}</p>
      </section>

      {liste("indices", t("indices"), t("ajouterIndice"))}
      {liste("points_cles", t("pointsCles"), t("ajouterPoint"))}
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
          <div lang={langue} dir={dir} className="flex justify-between gap-4 text-sm">
            <span>
              {[nomMatiere(ex.matiere, interfaceLangue), nomChapitre, `${ex.difficulte}/5`].filter(Boolean).join(" · ")}
            </span>
            <span className="font-semibold">{textes.titre}</span>
          </div>
        }
      >
        {onglet === "enonce" && <RenduMath contenu={textes.enonce || "…"} langue={langue} />}
        {onglet === "solution" && <RenduMath contenu={textes.solution || "…"} langue={langue} />}
        {onglet === "bilan" && (
          <div className="flex flex-col gap-6">
            <BlocListe titre={t("indices")} elements={textes.indices} langue={langue} />
            <BlocListe titre={t("pointsCles")} elements={textes.points_cles} langue={langue} />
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
            <input type="hidden" name="type" value={ex.type} />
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
  onAjouter,
  onRetirer,
  onFocus,
}: {
  titre: string;
  ajouter: string;
  retirer: string;
  elements: string[];
  dir: "ltr" | "rtl";
  onChange: (l: string[]) => void;
  onAjouter: () => void;
  onRetirer: (i: number) => void;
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
            onClick={() => onRetirer(i)}
            className="min-h-11 shrink-0 rounded-xl border border-border px-3 text-sm hover:border-accent"
          >
            {retirer}
          </button>
        </div>
      ))}
      <button type="button" onClick={onAjouter} className={`${boutonSecondaire} self-start`}>
        {ajouter}
      </button>
    </section>
  );
}

// Traduction des indices ou points clés : l'original au-dessus, sa traduction dessous
function ListeTraduite({
  titre,
  vide,
  originaux,
  elements,
  dirOriginal,
  dir,
  onChange,
  onFocus,
}: {
  titre: string;
  vide: string;
  originaux: string[];
  elements: string[];
  dirOriginal: "ltr" | "rtl";
  dir: "ltr" | "rtl";
  onChange: (l: string[]) => void;
  onFocus: () => void;
}) {
  return (
    <section className={`${carte} flex flex-col gap-3`}>
      <h2 className="text-sm font-medium">{titre}</h2>
      {originaux.length === 0 && <p className="text-sm text-muted">{vide}</p>}
      {originaux.map((original, i) => (
        <label key={i} className="flex flex-col gap-1.5">
          <span dir={dirOriginal} className="text-sm text-muted">
            {i + 1}. {original}
          </span>
          <textarea
            value={elements[i] ?? ""}
            onChange={(e) => onChange(originaux.map((_, k) => (k === i ? e.target.value : (elements[k] ?? ""))))}
            onFocus={onFocus}
            dir={dir}
            rows={2}
            className={`${champ} text-sm [unicode-bidi:plaintext]`}
          />
        </label>
      ))}
    </section>
  );
}

// Remplit toute la traduction à partir d'un texte à balises (même format que l'import rapide)
function CollerTraduction({
  exercice,
  onRemplir,
}: {
  exercice: ExerciceEdition;
  onRemplir: (t: TextesExercice) => void;
}) {
  const t = useTranslations("Editeur");
  const ti = useTranslations("Import");
  const [texte, setTexte] = useState("");
  const [message, setMessage] = useState<{ type: "erreur" | "succes"; texte: string } | null>(null);

  function remplir() {
    const erreur = (m: string) => setMessage({ type: "erreur", texte: m });
    const { exercices, erreurs } = lireImport(texte, true);
    if (erreurs.length > 0)
      return erreur(`${ti("ligne", { n: erreurs[0].ligne })} · ${ti(`pb_${erreurs[0].code}`, { detail: erreurs[0].detail })}`);
    if (exercices.length > 1) return erreur(t("traductionMultiple"));

    const lu = exercices[0];
    const trouve = lu.langue === exercice.langue ? lu.traduction : lu.original;
    if (!trouve) return erreur(t("traductionAbsente"));
    // Une liste absente du texte garde ce qui est déjà saisi ; une liste présente doit être complète
    const { indices, points_cles } = exercice;
    if (
      (trouve.indices.length && trouve.indices.length !== indices.length) ||
      (trouve.points_cles.length && trouve.points_cles.length !== points_cles.length)
    )
      return erreur(t("nombreDifferent", { indices: indices.length, points: points_cles.length }));

    const avant = exercice.traduction;
    onRemplir({
      titre: trouve.titre || avant.titre,
      enonce: trouve.enonce || avant.enonce,
      solution: trouve.solution || avant.solution,
      indices: trouve.indices.length ? trouve.indices : avant.indices,
      points_cles: trouve.points_cles.length ? trouve.points_cles : avant.points_cles,
    });
    setTexte("");
    setMessage({ type: "succes", texte: t("traductionRemplie") });
  }

  return (
    <details className={carte}>
      <summary className="min-h-11 cursor-pointer content-center font-semibold">{t("collerTraduction")}</summary>
      <div className="mt-3 flex flex-col gap-3">
        <p className="text-sm text-muted">{t("aideCollerTraduction")}</p>
        <textarea
          value={texte}
          onChange={(e) => {
            setTexte(e.target.value);
            setMessage(null);
          }}
          aria-label={t("collerTraduction")}
          dir="ltr"
          rows={6}
          className={zoneTexte}
        />
        {message && <Message type={message.type}>{message.texte}</Message>}
        <button type="button" onClick={remplir} disabled={!texte.trim()} className={`${boutonSecondaire} self-start`}>
          {t("remplir")}
        </button>
      </div>
    </details>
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
