import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BoutonImprimer } from "@/components/BoutonImprimer";
import { EnTete } from "@/components/EnTete";
import { FeuilleA4 } from "@/components/FeuilleA4";
import { RenduMath } from "@/components/RenduMath";
import { boutonSecondaire } from "@/components/ui";
import { directionOf, type Locale } from "@/i18n/config";
import { getProfilCourant } from "@/lib/auth";
import { photosDesTentatives } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";
import { FicheExercice, type Tentative } from "./FicheExercice";

export default async function PageExercice({ params }: PageProps<"/exercices/[id]">) {
  const { id } = await params;
  const t = await getTranslations("Fiche");
  const profil = await getProfilCourant();
  if (!profil) notFound();
  const supabase = await createClient();

  const { data: ex } = await supabase
    .from("exercices")
    .select("id, titre, langue, difficulte, enonce, chapitres(nom)")
    .eq("id", id)
    .maybeSingle();
  if (!ex) notFound();

  const chapitre = (ex.chapitres as unknown as { nom: string } | null)?.nom;
  const exercice = {
    id: ex.id as string,
    titre: ex.titre as string,
    langue: ex.langue as Locale,
    enonce: ex.enonce as string,
    enTete: [chapitre, `${ex.difficulte}/5`].filter(Boolean).join(" · "),
  };

  // Indices, solution, points clés : le RLS ne les renvoie à l'élève qu'après l'envoi du brouillon
  const chargerCorrection = () =>
    Promise.all([
      supabase.from("indices").select("contenu").eq("exercice_id", id).order("ordre"),
      supabase.from("solutions").select("contenu").eq("exercice_id", id).maybeSingle(),
      supabase.from("points_cles").select("contenu").eq("exercice_id", id).order("ordre"),
    ]);

  const conteneur = (contenu: React.ReactNode) => (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10 print:p-0">
      <EnTete />
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold" lang={exercice.langue} dir={directionOf(exercice.langue)}>
          {exercice.titre}
        </h1>
        <div className="flex flex-wrap gap-3">
          <BoutonImprimer />
          <Link href="/" className={boutonSecondaire}>
            {t("retourListe")}
          </Link>
        </div>
      </div>
      {contenu}
    </div>
  );

  // Vue admin : tout le contenu, sans tentative
  if (profil.role === "admin") {
    const [[{ data: indices }, { data: sol }, { data: points }], { data: essais }] = await Promise.all([
      chargerCorrection(),
      supabase
        .from("tentatives")
        .select("id, numero, auto_evaluation, envoyee_at")
        .eq("exercice_id", id)
        .order("numero", { ascending: false }),
    ]);
    return conteneur(
      <div className="flex flex-col gap-6">
        <div className="no-print flex flex-wrap gap-3">
          <Link href={`/admin/exercices/${id}`} className={boutonSecondaire}>
            {t("modifier")}
          </Link>
          {(essais ?? []).map((e) => (
            <Link key={e.id} href={`/admin/tentatives/${e.id}`} className={boutonSecondaire}>
              {t("tentativeN", { n: e.numero })} ·{" "}
              {e.auto_evaluation ? t(`eval_${e.auto_evaluation}`) : e.envoyee_at ? t("envoyee") : t("enCours")}
            </Link>
          ))}
        </div>
        <FeuilleA4>
          <RenduMath contenu={exercice.enonce} langue={exercice.langue} />
        </FeuilleA4>
        <FeuilleA4>
          <h2 className="mb-4 font-bold">{t("solution")}</h2>
          <RenduMath contenu={sol?.contenu ?? ""} langue={exercice.langue} />
          {(indices?.length ?? 0) > 0 && (
            <>
              <h2 className="mb-2 mt-8 font-bold">{t("indices")}</h2>
              {indices!.map((i, k) => (
                <RenduMath key={k} contenu={`**${k + 1}.** ${i.contenu}`} langue={exercice.langue} />
              ))}
            </>
          )}
          {(points?.length ?? 0) > 0 && (
            <>
              <h2 className="mb-2 mt-8 font-bold">{t("pointsCles")}</h2>
              {points!.map((p, k) => (
                <RenduMath key={k} contenu={`**${k + 1}.** ${p.contenu}`} langue={exercice.langue} />
              ))}
            </>
          )}
        </FeuilleA4>
      </div>,
    );
  }

  // Vue élève : sa dernière tentative
  const { data: tentatives } = await supabase
    .from("tentatives")
    .select("id, numero, brouillon_texte, envoyee_at, solution_vue_at, auto_evaluation, mon_erreur")
    .eq("exercice_id", id)
    .eq("eleve_id", profil.id)
    .order("numero", { ascending: false });
  const derniere = (tentatives?.[0] as Tentative | undefined) ?? null;
  const nbTerminees = tentatives?.filter((x) => x.auto_evaluation).length ?? 0;

  const [photos, correction] = await Promise.all([
    derniere ? photosDesTentatives([derniere.id]) : Promise.resolve(new Map()),
    derniere?.envoyee_at ? chargerCorrection() : Promise.resolve(null),
  ]);

  return conteneur(
    <FicheExercice
      eleveId={profil.id}
      exercice={exercice}
      tentative={derniere}
      photos={derniere ? (photos.get(derniere.id) ?? []) : []}
      indices={correction?.[0].data?.map((i) => i.contenu as string) ?? []}
      solution={(correction?.[1].data?.contenu as string | undefined) ?? null}
      pointsCles={correction?.[2].data?.map((p) => p.contenu as string) ?? []}
      nbTentativesTerminees={nbTerminees}
    />,
  );
}
