import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { EnTete } from "@/components/EnTete";
import { Rubriques } from "@/components/Rubriques";
import { TitreExercice } from "@/components/TitreExercice";
import { boutonPrincipal, boutonSecondaire, carte, Message } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { listerLecons } from "@/lib/lecons";
import { estMatiere, matiereDe, nomMatiere } from "@/lib/matieres";
import { lireParam, type Recherche } from "@/lib/rubriques";
import { createClient } from "@/lib/supabase/server";

// Leçons d'une matière (?matiere=...) et d'un chapitre (?chapitre=...), pour l'élève ou pour l'admin
export async function ListeLecons({ recherche, admin }: { recherche: Recherche; admin: boolean }) {
  const demandee = lireParam(recherche, "matiere");
  const matiere = estMatiere(demandee) ? demandee : null;
  const chapitre = lireParam(recherche, "chapitre");
  const t = await getTranslations("Lecons");
  const langue = (await getLocale()) as Locale;
  const toutes = await listerLecons(await createClient());

  const deLaMatiere = (toutes ?? []).filter((l) => !matiere || matiereDe(l) === matiere);
  const lecons = deLaMatiere.filter((l) => !chapitre || (l.chapitre_id ?? "aucun") === chapitre);
  const suffixe = matiere ? `?matiere=${matiere}` : "";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">
          {t("titre")}
          {matiere && ` · ${nomMatiere(matiere, langue)}`}
        </h1>
        {admin && (
          <div className="flex flex-wrap gap-3">
            <Link href={`/admin/chapitres${suffixe}`} className={boutonSecondaire}>
              {t("chapitres")}
            </Link>
            <Link href="/admin/exercices/import" className={boutonSecondaire}>
              {t("importer")}
            </Link>
            <Link href={`/admin/lecons/nouveau${suffixe}`} className={boutonPrincipal}>
              {t("ajouter")}
            </Link>
          </div>
        )}
      </div>
      <Rubriques active="lecons" matiere={matiere} chapitre={admin ? undefined : chapitre} admin={admin} />
      {admin && toutes === null && <Message type="erreur">{t("migration")}</Message>}

      {lecons.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {lecons.map((l) => (
            <li key={l.id}>
              <Link
                href={`${admin ? "/admin" : ""}/lecons/${l.id}`}
                className={`${carte} flex min-h-20 flex-wrap items-center justify-between gap-3 transition-colors hover:border-accent`}
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <TitreExercice exercice={l} className="text-lg font-semibold" />
                  <span className="text-sm text-muted">
                    {!matiere && `${nomMatiere(matiereDe(l), langue)} · `}
                    <bdi>{l.chapitres?.nom ?? t("sansChapitre")}</bdi>
                  </span>
                </span>
                {admin && (
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      l.publie ? "border-accent text-accent" : "border-border text-muted"
                    }`}
                  >
                    {l.publie ? t("publie") : t("brouillon")}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`${carte} text-muted`}>{chapitre && deLaMatiere.length > 0 ? t("aucuneChapitre") : t("aucune")}</p>
      )}
      {chapitre && matiere && (
        <Link href={`${admin ? "/admin" : ""}/lecons${suffixe}`} className={`${boutonSecondaire} self-start`}>
          {t("toutesMatiere")}
        </Link>
      )}
    </div>
  );
}
