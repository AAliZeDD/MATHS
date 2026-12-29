import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ajouterCommentaire, supprimerCommentaire } from "@/app/actions/commentaires";
import { EnTete } from "@/components/EnTete";
import { PhotosBrouillon } from "@/components/PhotosBrouillon";
import { RenduMath } from "@/components/RenduMath";
import { TitreExercice } from "@/components/TitreExercice";
import { boutonPrincipal, boutonSecondaire, carte } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { bilingue, enLangue, type LigneExercice } from "@/lib/bilingue";
import { photosDesTentatives } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";
import type { TypeErreur } from "@/lib/types";

// Une tentative de l'élève, vue par l'admin, avec commentaires
export default async function PageTentative({ params }: PageProps<"/admin/tentatives/[id]">) {
  const { id } = await params;
  const t = await getTranslations("Suivi");
  const tf = await getTranslations("Fiche");
  const format = await getFormatter();
  const supabase = await createClient();

  const { data: x } = await supabase
    .from("tentatives")
    .select(
      "*, exercices(*), profils(nom), commentaires(*)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!x) notFound();

  const ex = x.exercices as unknown as LigneExercice & { enonce: string };
  const enonce = enLangue(bilingue(ex.langue, ex.enonce, ex.enonce_trad), (await getLocale()) as Locale);
  const eleve = (x.profils as unknown as { nom: string } | null)?.nom;
  const commentaires = ((x.commentaires ?? []) as { id: string; contenu: string; created_at: string; lu_at?: string | null }[]).sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  const photos = (await photosDesTentatives([x.id])).get(x.id) ?? [];
  const date = (d: string | null) =>
    d ? format.dateTime(new Date(d), { dateStyle: "medium", timeStyle: "short" }) : "—";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">
          <TitreExercice exercice={ex} /> · {t("tentative", { n: x.numero })}
        </h1>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/tentatives" className={boutonSecondaire}>
            {t("retour")}
          </Link>
          <Link href={`/exercices/${x.exercice_id}`} className={boutonSecondaire}>
            {t("voirExercice")}
          </Link>
        </div>
      </div>

      <section className={`${carte} grid gap-3 sm:grid-cols-2`}>
        <Info label={t("eleve")} valeur={eleve ?? "—"} />
        <Info label={t("resultat")} valeur={x.auto_evaluation ? tf(`eval_${x.auto_evaluation}`) : t("pasDeBilan")} />
        {x.type_erreur && <Info label={tf("typeErreur")} valeur={tf(`erreur_${x.type_erreur as TypeErreur}`)} />}
        <Info label={t("commencee")} valeur={date(x.created_at)} />
        <Info label={t("brouillonEnvoye")} valeur={date(x.envoyee_at)} />
        <Info label={t("solutionVueA")} valeur={x.solution_vue_at ? date(x.solution_vue_at) : t("nonVue")} />
      </section>

      {x.mon_erreur && (
        <section className={carte}>
          <h2 className="mb-2 font-semibold">{tf("monErreur")}</h2>
          <p dir="auto" className="whitespace-pre-wrap [unicode-bidi:plaintext]">
            {x.mon_erreur}
          </p>
        </section>
      )}

      <section className={`${carte} flex flex-col gap-3`}>
        <h2 className="font-semibold">{t("brouillon")}</h2>
        {x.brouillon_texte.trim() ? (
          <p dir="auto" className="whitespace-pre-wrap leading-relaxed [unicode-bidi:plaintext]">
            {x.brouillon_texte}
          </p>
        ) : (
          <p className="text-muted">{t("pasDeTexte")}</p>
        )}
        {photos.length > 0 && (
          <PhotosBrouillon eleveId={x.eleve_id} tentativeId={x.id} photos={photos} modifiable={false} />
        )}
      </section>

      <details className={carte}>
        <summary className="min-h-11 cursor-pointer content-center font-semibold">{tf("revoirEnonce")}</summary>
        <div className="mt-4">
          <RenduMath contenu={enonce.texte} langue={enonce.langue} />
        </div>
      </details>

      <section className={`${carte} flex flex-col gap-4`}>
        <h2 className="font-semibold">{t("commentaires")}</h2>
        {commentaires.map((c) => (
          <div key={c.id} className="flex items-start justify-between gap-3 rounded-xl bg-bg p-3">
            <div className="min-w-0">
              <p className="text-xs text-muted">
                {date(c.created_at)}
                {/* lu_at absent : migration 8 pas appliquée */}
                {c.lu_at !== undefined && ` · ${c.lu_at ? t("luLe", { date: date(c.lu_at) }) : t("pasEncoreLu")}`}
              </p>
              <p dir="auto" className="whitespace-pre-wrap [unicode-bidi:plaintext]">
                {c.contenu}
              </p>
            </div>
            <form action={supprimerCommentaire}>
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="tentative_id" value={x.id} />
              <button type="submit" className="min-h-11 rounded-lg px-3 text-sm font-semibold text-danger">
                {t("supprimer")}
              </button>
            </form>
          </div>
        ))}
        <form action={ajouterCommentaire} className="flex flex-col gap-3">
          <input type="hidden" name="tentative_id" value={x.id} />
          <textarea
            name="contenu"
            required
            rows={3}
            dir="auto"
            placeholder={t("placeholderCommentaire")}
            className="w-full rounded-xl border border-border bg-bg p-3 text-text outline-none [unicode-bidi:plaintext] focus:border-accent"
          />
          <button type="submit" className={`${boutonPrincipal} self-start`}>
            {t("commenter")}
          </button>
        </form>
      </section>
    </div>
  );
}

function Info({ label, valeur }: { label: string; valeur: string }) {
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      <p className="font-semibold">{valeur}</p>
    </div>
  );
}
