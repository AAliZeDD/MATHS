import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { EnTete } from "@/components/EnTete";
import { Rubriques } from "@/components/Rubriques";
import { TitreExercice } from "@/components/TitreExercice";
import { boutonPrincipal, boutonSecondaire, carte, Message } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import type { LigneExercice } from "@/lib/bilingue";
import { estMatiere, matiereDe, nomLangue, nomMatiere, trierParMatiere } from "@/lib/matieres";
import { sujetsDisponibles } from "@/lib/exercices";
import { lireParam, rubriqueDe, typeDe, type Recherche } from "@/lib/rubriques";
import { createClient } from "@/lib/supabase/server";
import { toutLire } from "@/lib/toutLire";
import type { TypeExercice } from "@/lib/types";

type LigneAdmin = LigneExercice & {
  id: string;
  matiere?: string | null;
  type?: string | null;
  chapitre_nom: string | null;
  difficulte: number;
  publie: boolean;
  bilingue?: boolean;
};

// Tous les exercices ou tous les sujets d'examen (publiés et en préparation)
export async function ListeExercicesAdmin({ type, recherche }: { type: TypeExercice; recherche: Recherche }) {
  const sujets = type === "sujet";
  const choix = lireParam(recherche, "matiere");
  const matiere = estMatiere(choix) ? choix : null;
  const suffixe = matiere ? `?matiere=${matiere}` : "";
  const langue = (await getLocale()) as Locale;
  const t = await getTranslations("ExercicesAdmin");
  const supabase = await createClient();
  const lignes = await toutLire<LigneAdmin>((de, a) =>
    supabase
      .from("exercices_avec_statut")
      .select("*")
      .order("chapitre_ordre", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(de, a),
  );
  const tous = lignes.filter((e) => typeDe(e) === type);
  const migration = sujets && tous.length === 0 && (await sujetsDisponibles(supabase)) === false;
  const exercices = trierParMatiere(tous).filter((e) => !matiere || matiereDe(e) === matiere);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">
          {t(sujets ? "titreSujets" : "titre")}
          {matiere && ` · ${nomMatiere(matiere, langue)}`}
        </h1>
        <div className="flex flex-wrap gap-3">
          <Link href={`/admin/chapitres${suffixe}`} className={boutonSecondaire}>
            {t("chapitres")}
          </Link>
          <Link href="/admin/exercices/import" className={boutonSecondaire}>
            {t("importer")}
          </Link>
          <Link href={`/admin/exercices/nouveau?type=${type}${matiere ? `&matiere=${matiere}` : ""}`} className={boutonPrincipal}>
            {t(sujets ? "ajouterSujet" : "ajouter")}
          </Link>
        </div>
      </div>

      <Rubriques active={rubriqueDe(type)} matiere={matiere} admin />
      {migration && <Message type="erreur">{t("migration")}</Message>}

      <section className={carte}>
        {exercices.length > 0 ? (
          <ul className="flex flex-col divide-y divide-border">
            {exercices.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/admin/exercices/${e.id}`}
                  className="flex min-h-14 flex-wrap items-center justify-between gap-2 py-3 hover:text-accent"
                >
                  <span className="flex flex-col">
                    <TitreExercice exercice={e} className="font-semibold" />
                    <span className="text-sm text-muted">
                      {!matiere && `${nomMatiere(matiereDe(e), langue)} · `}
                      {(e.chapitre_nom || !sujets) && `${e.chapitre_nom ?? t("sansChapitre")} · `}
                      {t("difficulte", { n: e.difficulte })} ·{" "}
                      {e.bilingue ? `${nomLangue("fr", matiereDe(e))} + العربية` : nomLangue(e.langue, matiereDe(e))}
                    </span>
                  </span>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                      e.publie ? "border-accent text-accent" : "border-border text-muted"
                    }`}
                  >
                    {e.publie ? t("publie") : t("brouillon")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">{matiere && tous.length > 0 ? t(sujets ? "aucunSujetMatiere" : "aucunMatiere") : t(sujets ? "aucunSujet" : "aucun")}</p>
        )}
      </section>
    </div>
  );
}
