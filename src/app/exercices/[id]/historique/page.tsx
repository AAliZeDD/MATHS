import { getFormatter, getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EnTete } from "@/components/EnTete";
import { PhotosBrouillon } from "@/components/PhotosBrouillon";
import { TitreExercice } from "@/components/TitreExercice";
import { boutonSecondaire, carte } from "@/components/ui";
import { getProfilCourant } from "@/lib/auth";
import { photosDesTentatives } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";
import type { AutoEvaluation, TypeErreur } from "@/lib/types";

// Historique des tentatives d'un exercice (masqué pendant un essai en cours)
export default async function PageHistorique({ params }: PageProps<"/exercices/[id]/historique">) {
  const { id } = await params;
  const t = await getTranslations("Historique");
  const tf = await getTranslations("Fiche");
  const format = await getFormatter();
  const profil = await getProfilCourant();
  if (!profil) notFound();
  const supabase = await createClient();

  const { data: ex } = await supabase.from("exercices").select("*").eq("id", id).maybeSingle();
  if (!ex) notFound();

  const { data: tentatives } = await supabase
    .from("tentatives")
    .select(
      "*, commentaires(id, contenu, created_at)",
    )
    .eq("exercice_id", id)
    .order("numero", { ascending: false });

  const liste = tentatives ?? [];
  // Pendant un essai (dernière tentative de l'élève non terminée), les anciennes tentatives sont cachées
  const essaiEnCours = profil.role === "eleve" && liste.length > 0 && !liste[0].auto_evaluation;
  const photos = essaiEnCours ? new Map() : await photosDesTentatives(liste.map((x) => x.id));
  const date = (d: string) => format.dateTime(new Date(d), { dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">
          {t("titre")} :{" "}
          <TitreExercice exercice={ex} />
        </h1>
        <Link href={`/exercices/${id}`} className={boutonSecondaire}>
          {t("retourExercice")}
        </Link>
      </div>

      {essaiEnCours ? (
        <p className={`${carte} text-muted`}>{t("masque")}</p>
      ) : liste.length === 0 ? (
        <p className={`${carte} text-muted`}>{t("aucune")}</p>
      ) : (
        <ol className="flex flex-col gap-4">
          {liste.map((x) => (
            <li key={x.id} className={`${carte} flex flex-col gap-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">{t("tentative", { n: x.numero })}</h2>
                <span className="text-sm text-muted">{date(x.created_at)}</span>
              </div>
              <p className="font-semibold text-accent">
                {x.auto_evaluation ? tf(`eval_${x.auto_evaluation as AutoEvaluation}`) : t("nonTerminee")}
                {x.type_erreur && ` · ${tf(`erreur_${x.type_erreur as TypeErreur}`)}`}
              </p>
              {x.solution_vue_at && <p className="text-sm text-muted">{t("solutionVue")}</p>}
              {x.mon_erreur && (
                <div>
                  <p className="text-sm font-medium text-muted">{tf("monErreur")}</p>
                  <p dir="auto" className="whitespace-pre-wrap [unicode-bidi:plaintext]">
                    {x.mon_erreur}
                  </p>
                </div>
              )}
              {x.brouillon_texte.trim() && (
                <details>
                  <summary className="min-h-11 cursor-pointer content-center text-sm font-medium">
                    {t("voirBrouillon")}
                  </summary>
                  <p dir="auto" className="mt-2 whitespace-pre-wrap [unicode-bidi:plaintext]">
                    {x.brouillon_texte}
                  </p>
                </details>
              )}
              {(photos.get(x.id)?.length ?? 0) > 0 && (
                <PhotosBrouillon eleveId={x.eleve_id} tentativeId={x.id} photos={photos.get(x.id)!} modifiable={false} />
              )}
              {x.commentaires?.length > 0 && (
                <div className="flex flex-col gap-2 border-t border-border pt-3">
                  <p className="text-sm font-medium">{t("commentaires")}</p>
                  {x.commentaires.map((c: { id: string; contenu: string }) => (
                    <p key={c.id} dir="auto" className="rounded-xl bg-bg p-3 whitespace-pre-wrap [unicode-bidi:plaintext]">
                      {c.contenu}
                    </p>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
