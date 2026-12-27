import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { EnTete } from "@/components/EnTete";
import { TitreExercice } from "@/components/TitreExercice";
import { boutonPrincipal, boutonSecondaire, carte } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";

// Liste de tous les exercices (publiés et en préparation)
export default async function PageExercicesAdmin() {
  const t = await getTranslations("ExercicesAdmin");
  const supabase = await createClient();
  const { data: exercices } = await supabase
    .from("exercices_avec_statut")
    .select("*")
    .order("chapitre_ordre", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t("titre")}</h1>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/chapitres" className={boutonSecondaire}>
            {t("chapitres")}
          </Link>
          <Link href="/admin/exercices/import" className={boutonSecondaire}>
            {t("importer")}
          </Link>
          <Link href="/admin/exercices/nouveau" className={boutonPrincipal}>
            {t("ajouter")}
          </Link>
        </div>
      </div>

      <section className={carte}>
        {exercices && exercices.length > 0 ? (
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
                      {e.chapitre_nom ?? t("sansChapitre")} · {t("difficulte", { n: e.difficulte })} ·{" "}
                      {e.bilingue ? "FR + AR" : e.langue.toUpperCase()}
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
          <p className="text-sm text-muted">{t("aucun")}</p>
        )}
      </section>
    </div>
  );
}
