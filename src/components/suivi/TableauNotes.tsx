"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { enregistrerNotes, type CaseNote } from "@/app/actions/suivi";
import { boutonPrincipal, carte, Message } from "@/components/ui";
import { PastilleMatiere } from "@/components/suivi/PastilleMatiere";
import type { Locale } from "@/i18n/config";
import { nomMatiere } from "@/lib/matieres";
import { bilanNotes, lireNote, TYPES_NOTE, type Moyenne, type Note, type TypeNote } from "@/lib/notes";

type Cases = Record<string, string>;
const cle = (matiere: string, type: TypeNote) => `${matiere}:${type}`;

/**
 * Notes d'un trimestre : moyenne générale, matières à renforcer, puis une ligne par matière.
 * eleveId : l'admin remplit les cases (la moyenne se recalcule pendant la saisie). Sans eleveId : lecture seule.
 */
export function TableauNotes({ notes, trimestre, eleveId }: { notes: Omit<Note, "trimestre">[]; trimestre: number; eleveId?: string }) {
  const t = useTranslations("Notes");
  const format = useFormatter();
  const langue = useLocale() as Locale;
  const nombre = (n: number) => format.number(n, { maximumFractionDigits: 2 });

  const enregistrees: Cases = Object.fromEntries(notes.map((n) => [cle(n.matiere, n.type), String(n.valeur).replace(".", ",")]));
  const [saisie, setSaisie] = useState<Cases>({}); // seulement les cases touchées
  const [enCours, lancer] = useTransition();
  const [etat, setEtat] = useState<"ok" | "invalide" | "echec" | null>(null);

  const cases = { ...enregistrees, ...saisie };
  const lues = Object.entries(cases).map(([c, texte]) => {
    const [matiere, type] = c.split(":") as [string, TypeNote];
    return { c, matiere, type, valeur: lireNote(texte) };
  });
  const bilan = bilanNotes(lues.flatMap(({ matiere, type, valeur }) => (typeof valeur === "number" ? [{ matiere, type, valeur }] : [])));
  const modifiees = Object.keys(saisie).filter((c) => saisie[c].trim() !== (enregistrees[c] ?? ""));

  function enregistrer() {
    const aEnvoyer = lues.filter((l) => modifiees.includes(l.c));
    if (aEnvoyer.some((l) => l.valeur === undefined)) return setEtat("invalide");
    setEtat(null);
    lancer(async () => {
      const envoi = aEnvoyer.map(({ matiere, type, valeur }) => ({ matiere, type, valeur }) as CaseNote);
      const resultat = await enregistrerNotes(eleveId!, trimestre, envoi).catch(() => ({ ok: false }));
      setEtat(resultat.ok ? "ok" : "echec");
      if (resultat.ok) setSaisie({});
    });
  }

  const afficher = (m: Moyenne | null) => (m ? nombre(m.valeur) : "—");

  return (
    <div className="flex flex-col gap-4">
      <section className={`${carte} flex flex-wrap items-center gap-x-10 gap-y-4`}>
        <div>
          <h2 className="text-sm text-muted">{t("generale")}</h2>
          <p>
            <span className="text-4xl font-bold">{afficher(bilan.generale)}</span>
            {bilan.generale && <span className="text-muted"> / 20</span>}
          </p>
          {bilan.generale?.provisoire && <p className="text-sm text-muted">{t("provisoireGenerale")}</p>}
        </div>
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="mb-2 text-sm text-muted">{t("aRenforcer")}</h2>
          {bilan.aRenforcer.length > 0 ? (
            <ol className="flex flex-wrap gap-x-5 gap-y-2">
              {bilan.aRenforcer.map((code) => (
                <li key={code} className="flex items-center gap-2 font-semibold">
                  <PastilleMatiere code={code} />
                  {nomMatiere(code, langue)}
                </li>
              ))}
            </ol>
          ) : (
            <p>{t(bilan.generale ? "rienARenforcer" : "aucuneNote")}</p>
          )}
        </div>
      </section>

      <form
        className={`${carte} flex flex-col gap-2`}
        onSubmit={(e) => {
          e.preventDefault();
          enregistrer();
        }}
      >
        <ul className="flex flex-col divide-y divide-border">
          {bilan.matieres.map(({ code, coefficient, moyenne }) => (
            <li key={code} className="flex flex-col gap-3 py-4 first:pt-0 lg:flex-row lg:items-end">
              <div className="flex items-center gap-3 lg:w-64 lg:shrink-0">
                <PastilleMatiere code={code} />
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{nomMatiere(code, langue)}</h3>
                  <p className="text-sm text-muted">{t("coefficient", { n: coefficient })}</p>
                </div>
                <p className="text-end">
                  <span className={`text-xl font-bold ${moyenne && moyenne.valeur < 10 ? "text-danger" : ""}`}>{afficher(moyenne)}</span>
                  {moyenne?.provisoire && <span className="block text-xs text-muted">{t("provisoire")}</span>}
                </p>
              </div>
              <div className="grid flex-1 grid-cols-3 gap-2 sm:grid-cols-5">
                {TYPES_NOTE.map((type) => {
                  const c = cle(code, type);
                  const valeur = cases[c] ?? "";
                  if (!eleveId)
                    return valeur ? (
                      <p key={type} className="flex flex-col">
                        <span className="text-xs text-muted">{t(`type_${type}`)}</span>
                        <span className="font-semibold">{valeur}</span>
                      </p>
                    ) : null;
                  const invalide = lireNote(valeur) === undefined;
                  return (
                    <label key={type} className="flex flex-col justify-end gap-1">
                      <span className="text-xs text-muted">{t(`type_${type}`)}</span>
                      <input
                        value={valeur}
                        onChange={(e) => {
                          setSaisie((s) => ({ ...s, [c]: e.target.value }));
                          setEtat(null);
                        }}
                        disabled={enCours}
                        inputMode="decimal"
                        autoComplete="off"
                        aria-label={`${nomMatiere(code, langue)}, ${t(`type_${type}`)}`}
                        aria-invalid={invalide || undefined}
                        className={`min-h-11 w-full min-w-0 rounded-xl border bg-bg px-2 text-center text-text outline-none focus:border-accent ${
                          invalide ? "border-danger" : "border-border"
                        }`}
                      />
                    </label>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
        {eleveId && (
          <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-3 bg-card px-1 py-3">
            <button type="submit" disabled={enCours || modifiees.length === 0} className={boutonPrincipal}>
              {t(enCours ? "enregistrement" : "enregistrer")}
            </button>
            {etat && <Message type={etat === "ok" ? "succes" : "erreur"}>{t(`etat_${etat}`)}</Message>}
          </div>
        )}
      </form>
      <p className="text-sm text-muted">{t("formule")}</p>
    </div>
  );
}
