import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { BlocsMatieres } from "@/components/BlocsMatieres";
import { ChoixMatiere } from "@/components/ChoixMatiere";
import { EnTete } from "@/components/EnTete";
import { TitreExercice } from "@/components/TitreExercice";
import { boutonPrincipal, boutonSecondaire, carte } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import type { LigneExercice } from "@/lib/bilingue";
import { estMatiere, matiereDe, nomLangue, nomMatiere, resumerMatieres, trierParMatiere } from "@/lib/matieres";
import { createClient } from "@/lib/supabase/server";
import { toutLire } from "@/lib/toutLire";
import type { Chapitre } from "@/lib/types";

type LigneAdmin = LigneExercice & {
  id: string;
  matiere?: string | null;
  chapitre_id: string | null;
  chapitre_nom: string | null;
  statut: string;
  difficulte: number;
  publie: boolean;
  bilingue?: boolean;
};

// Liste de tous les exercices (publiés et en préparation)
export default async function PageExercicesAdmin({ searchParams }: PageProps<"/admin/exercices">) {
  const choix = (await searchParams).matiere;
  const matiere = estMatiere(choix) ? choix : null;
  const suffixe = matiere ? `?matiere=${matiere}` : "";
  const langue = (await getLocale()) as Locale;
  const t = await getTranslations("ExercicesAdmin");
  const supabase = await createClient();
  const [tous, { data: chapitres }] = await Promise.all([
    toutLire<LigneAdmin>((de, a) =>
      supabase
        .from("exercices_avec_statut")
        .select("*")
        .order("chapitre_ordre", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false })
        .order("id")
        .range(de, a),
    ),
    supabase.from("chapitres").select("*").order("ordre").order("nom"),
  ]);
  const exercices = trierParMatiere(tous).filter((e) => !matiere || matiereDe(e) === matiere);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t("titre")}</h1>
        <div className="flex flex-wrap gap-3">
          <Link href={`/admin/chapitres${suffixe}`} className={boutonSecondaire}>
            {t("chapitres")}
          </Link>
          <Link href="/admin/exercices/import" className={boutonSecondaire}>
            {t("importer")}
          </Link>
          <Link href={`/admin/exercices/nouveau${suffixe}`} className={boutonPrincipal}>
            {t("ajouter")}
          </Link>
        </div>
      </div>

      {matiere ? (
        <ChoixMatiere base="/admin/exercices" active={matiere} toutes />
      ) : (
        <BlocsMatieres matieres={resumerMatieres(tous, (chapitres ?? []) as Chapitre[])} admin />
      )}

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
                      {e.chapitre_nom ?? t("sansChapitre")} · {t("difficulte", { n: e.difficulte })} ·{" "}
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
          <p className="text-sm text-muted">{matiere && tous.length > 0 ? t("aucunMatiere") : t("aucun")}</p>
        )}
      </section>
    </div>
  );
}
