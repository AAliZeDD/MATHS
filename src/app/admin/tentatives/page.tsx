import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { EnTete } from "@/components/EnTete";
import { TitreExercice } from "@/components/TitreExercice";
import { carte } from "@/components/ui";
import type { LigneExercice } from "@/lib/bilingue";
import type { Locale } from "@/i18n/config";
import { matiereDe, nomMatiere } from "@/lib/matieres";
import { createClient } from "@/lib/supabase/server";
import type { Chapitre } from "@/lib/types";

// Dernières tentatives de l'élève, toutes exercices confondus
export default async function PageTentatives() {
  const t = await getTranslations("Suivi");
  const tf = await getTranslations("Fiche");
  const langue = (await getLocale()) as Locale;
  const format = await getFormatter();
  const supabase = await createClient();

  const { data: tentatives } = await supabase
    .from("tentatives")
    .select(
      "id, numero, created_at, envoyee_at, solution_vue_at, auto_evaluation, exercices(*, chapitres(*)), profils(nom), commentaires(count)",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <h1 className="text-2xl font-bold">{t("titre")}</h1>
      {tentatives && tentatives.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {tentatives.map((x) => {
            const ex = x.exercices as unknown as
              | (LigneExercice & { matiere?: string | null; chapitres: Chapitre | null })
              | null;
            const eleve = (x.profils as unknown as { nom: string } | null)?.nom;
            const nbCom = (x.commentaires as unknown as { count: number }[])?.[0]?.count ?? 0;
            const etat = x.auto_evaluation
              ? tf(`eval_${x.auto_evaluation}`)
              : x.envoyee_at
                ? t("envoyee")
                : t("enCours");
            return (
              <li key={x.id}>
                <Link
                  href={`/admin/tentatives/${x.id}`}
                  className={`${carte} flex min-h-20 flex-wrap items-center justify-between gap-3 hover:border-accent`}
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    {ex && <TitreExercice exercice={ex} className="font-semibold" />}
                    <span className="text-sm text-muted">
                      {ex && `${nomMatiere(matiereDe(ex.chapitres ?? ex), langue)} · `}
                      {eleve} · {t("tentative", { n: x.numero })} ·{" "}
                      {format.dateTime(new Date(x.created_at), { dateStyle: "medium", timeStyle: "short" })}
                      {x.solution_vue_at && ` · ${t("solutionVue")}`}
                      {nbCom > 0 && ` · ${t("nbCommentaires", { n: nbCom })}`}
                    </span>
                  </span>
                  <span className="rounded-full border border-accent px-3 py-1 text-xs font-semibold text-accent">
                    {etat}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className={`${carte} text-muted`}>{t("aucune")}</p>
      )}
    </div>
  );
}
