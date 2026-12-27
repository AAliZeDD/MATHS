"use client";

import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDeferredValue, useState, useTransition } from "react";
import type { EtatEnregistrement } from "@/app/actions/exercices";
import { enregistrerLecon, supprimerLecon } from "@/app/actions/lecons";
import { FeuilleA4 } from "@/components/FeuilleA4";
import { RenduMath } from "@/components/RenduMath";
import { boutonPrincipal, boutonSecondaire, carte, Message } from "@/components/ui";
import { directionOf, type Locale } from "@/i18n/config";
import { autreLangue } from "@/lib/bilingue";
import { MATIERES, matiereDe, nomLangue, type CodeMatiere } from "@/lib/matieres";
import type { Chapitre, LeconEdition } from "@/lib/types";

const champ =
  "min-h-11 w-full rounded-xl border border-border bg-bg px-3 py-2 text-text outline-none focus:border-accent";

// Écrire une leçon (Markdown + formules), avec l'aperçu à côté et une version dans l'autre langue si besoin
export function EditeurLecon({ initial, chapitres }: { initial: LeconEdition; chapitres: Chapitre[] }) {
  const t = useTranslations("Editeur");
  const tl = useTranslations("Lecons");
  const interfaceLangue = useLocale() as Locale;
  const router = useRouter();
  const [lecon, setLecon] = useState(initial);
  const [enTraduction, setEnTraduction] = useState(false);
  const [etat, setEtat] = useState<EtatEnregistrement>({ erreur: null });
  const [enCours, start] = useTransition();

  const maj = (valeurs: Partial<LeconEdition>) => {
    setLecon((l) => ({ ...l, ...valeurs }));
    setEtat({ erreur: null });
  };
  const langue = enTraduction ? autreLangue(lecon.langue) : lecon.langue;
  const dir = directionOf(langue);
  const textes = enTraduction ? lecon.traduction : lecon;
  const majTextes = (valeurs: Partial<LeconEdition["traduction"]>) =>
    maj(enTraduction ? { traduction: { ...lecon.traduction, ...valeurs } } : valeurs);
  const apercu = useDeferredValue(textes.contenu);

  function enregistrer() {
    start(async () => {
      const resultat = await enregistrerLecon(lecon);
      setEtat(resultat);
      if (resultat.ok && resultat.id && !lecon.id) {
        setLecon((l) => ({ ...l, id: resultat.id }));
        router.replace(`/admin/lecons/${resultat.id}`);
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={enregistrer} disabled={enCours} className={boutonPrincipal}>
          {enCours ? t("enregistrement") : t("enregistrer")}
        </button>
        {lecon.id && (
          <>
            <Link href={`/lecons/${lecon.id}`} className={boutonSecondaire}>
              {tl("voir")}
            </Link>
            <form
              action={supprimerLecon}
              onSubmit={(e) => {
                if (!window.confirm(tl("confirmerSuppression"))) e.preventDefault();
              }}
            >
              <input type="hidden" name="id" value={lecon.id} />
              <button type="submit" className={`${boutonSecondaire} text-danger`}>
                {t("supprimer")}
              </button>
            </form>
          </>
        )}
        {etat.erreur && (
          <Message type="erreur">{etat.erreur === "migration" ? tl("migration") : t(`erreur_${etat.erreur}`)}</Message>
        )}
        {etat.ok && <Message type="succes">{t("enregistre")}</Message>}
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-5">
          <div role="group" className="inline-flex self-start rounded-xl border border-border bg-card p-1">
            {[false, true].map((trad) => (
              <button
                key={String(trad)}
                type="button"
                aria-pressed={enTraduction === trad}
                onClick={() => setEnTraduction(trad)}
                className={`min-h-11 rounded-lg px-3 text-sm font-semibold ${
                  enTraduction === trad ? "bg-accent text-on-accent" : "hover:text-accent"
                }`}
              >
                {trad ? t("versionTraduite") : t("versionOriginale")} ·{" "}
                <bdi>{nomLangue(trad ? autreLangue(lecon.langue) : lecon.langue, lecon.matiere)}</bdi>
              </button>
            ))}
          </div>
          <section className={`${carte} flex flex-col gap-4`}>
            {!enTraduction && (
              <>
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium">{t("matiere")}</span>
                    <select
                      value={lecon.matiere}
                      onChange={(e) => maj({ matiere: e.target.value as CodeMatiere, chapitre_id: null })}
                      className={champ}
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
                      value={lecon.chapitre_id ?? ""}
                      onChange={(e) => maj({ chapitre_id: e.target.value || null })}
                      className={champ}
                    >
                      <option value="">{t("sansChapitre")}</option>
                      {chapitres
                        .filter((c) => matiereDe(c) === lecon.matiere)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nom}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium">{tl("langue")}</span>
                    <select
                      value={lecon.langue}
                      onChange={(e) => maj({ langue: e.target.value as Locale })}
                      className={champ}
                    >
                      <option value="fr">{nomLangue("fr", lecon.matiere)}</option>
                      <option value="ar">العربية</option>
                    </select>
                  </label>
                </div>
                <label className="flex min-h-11 items-center gap-3">
                  <input
                    type="checkbox"
                    checked={lecon.publie}
                    onChange={(e) => maj({ publie: e.target.checked })}
                    className="size-5 accent-[var(--accent)]"
                  />
                  <span>{t("publie")}</span>
                </label>
              </>
            )}
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">{t("titre")}</span>
              <input value={textes.titre} onChange={(e) => majTextes({ titre: e.target.value })} dir={dir} className={champ} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">{tl("contenu")}</span>
              <textarea
                value={textes.contenu}
                onChange={(e) => majTextes({ contenu: e.target.value })}
                dir={dir}
                rows={20}
                className={`${champ} text-sm leading-relaxed [unicode-bidi:plaintext]`}
              />
            </label>
            <p className="text-xs text-muted">{tl("aideContenu")}</p>
          </section>
        </div>
        <div className="lg:sticky lg:top-4">
          <FeuilleA4
            enTete={
              <div lang={langue} dir={dir} className="font-semibold">
                {textes.titre || "…"}
              </div>
            }
          >
            <RenduMath contenu={apercu || "…"} langue={langue} />
          </FeuilleA4>
        </div>
      </div>
    </div>
  );
}
