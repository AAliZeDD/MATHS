import { getLocale, getTranslations } from "next-intl/server";
import {
  ajouterChapitre,
  deplacerChapitre,
  renommerChapitre,
  supprimerChapitre,
} from "@/app/actions/chapitres";
import { ChoixMatiere } from "@/components/ChoixMatiere";
import { EnTete } from "@/components/EnTete";
import { boutonPrincipal, boutonSecondaire, carte, Message } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { matieresDisponibles } from "@/lib/exercices";
import { MATIERE_PAR_DEFAUT, matiereDe, nomMatiere } from "@/lib/matieres";
import { createClient } from "@/lib/supabase/server";

const champ =
  "min-h-11 w-full rounded-xl border border-border bg-bg px-3 text-text outline-none focus:border-accent";
const petitBouton =
  "inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border px-3 text-sm font-semibold hover:border-accent disabled:opacity-40";

// Chapitres d'une matière (?matiere=..., maths par défaut)
export default async function PageChapitres({ searchParams }: PageProps<"/admin/chapitres">) {
  const choix = (await searchParams).matiere;
  const matiere = matiereDe({ matiere: typeof choix === "string" ? choix : null });
  const t = await getTranslations("Chapitres");
  const supabase = await createClient();
  const [{ data: tous }, migration] = await Promise.all([
    supabase.from("chapitres").select("*").order("ordre").order("nom"),
    matieresDisponibles(supabase),
  ]);
  const chapitres = tous?.filter((c) => matiereDe(c) === matiere);
  const bloque = migration === false && matiere !== MATIERE_PAR_DEFAUT;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <h1 className="text-2xl font-bold">
        {t("titre")} · {nomMatiere(matiere, (await getLocale()) as Locale)}
      </h1>
      <ChoixMatiere base="/admin/chapitres" active={matiere} />
      {bloque && <Message type="erreur">{t("migration")}</Message>}

      <section className={carte}>
        <form action={ajouterChapitre} className="flex flex-col gap-3 sm:flex-row">
          <input type="hidden" name="matiere" value={matiere} />
          <input name="nom" required disabled={bloque} placeholder={t("nouveau")} aria-label={t("nouveau")} className={champ} />
          <button type="submit" disabled={bloque} className={boutonPrincipal}>
            {t("ajouter")}
          </button>
        </form>
      </section>

      <section className={carte}>
        {chapitres && chapitres.length > 0 ? (
          <ul className="flex flex-col divide-y divide-border">
            {chapitres.map((c, i) => (
              <li key={c.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                <form action={renommerChapitre} className="flex flex-1 gap-2">
                  <input type="hidden" name="id" value={c.id} />
                  <input name="nom" defaultValue={c.nom} required aria-label={t("nom")} className={champ} />
                  <button type="submit" className={petitBouton}>
                    {t("renommer")}
                  </button>
                </form>
                <div className="flex gap-2">
                  <form action={deplacerChapitre}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="sens" value="haut" />
                    <button type="submit" disabled={i === 0} className={petitBouton} aria-label={t("monter")}>
                      ↑
                    </button>
                  </form>
                  <form action={deplacerChapitre}>
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="sens" value="bas" />
                    <button
                      type="submit"
                      disabled={i === chapitres.length - 1}
                      className={petitBouton}
                      aria-label={t("descendre")}
                    >
                      ↓
                    </button>
                  </form>
                  <form action={supprimerChapitre}>
                    <input type="hidden" name="id" value={c.id} />
                    <button type="submit" className={`${boutonSecondaire} text-danger`}>
                      {t("supprimer")}
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{t("aucun")}</p>
        )}
        <p className="mt-4 text-xs text-muted">{t("noteSuppression")}</p>
      </section>
    </div>
  );
}
