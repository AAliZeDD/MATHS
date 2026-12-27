import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BoutonImprimer } from "@/components/BoutonImprimer";
import { EnTete } from "@/components/EnTete";
import { FeuilleA4 } from "@/components/FeuilleA4";
import { boutonSecondaire } from "@/components/ui";
import {
  BasculeVersion,
  EnTeteFeuille,
  FournisseurVersion,
  RenduVersion,
  TexteVersion,
} from "@/components/VersionExercice";
import type { Locale } from "@/i18n/config";
import { getProfilCourant } from "@/lib/auth";
import { bilingue, titreBilingue } from "@/lib/bilingue";
import { infosMatiere, matiereDe, nomMatiere } from "@/lib/matieres";
import { photosDesTentatives } from "@/lib/photos";
import { prochaineRevision, type Essai } from "@/lib/revision";
import { rubriqueDe, typeDe } from "@/lib/rubriques";
import { createClient } from "@/lib/supabase/server";
import type { AutoEvaluation, Chapitre } from "@/lib/types";
import { FicheExercice, type Tentative } from "./FicheExercice";

export default async function PageExercice({ params }: PageProps<"/exercices/[id]">) {
  const { id } = await params;
  const t = await getTranslations("Fiche");
  const profil = await getProfilCourant();
  if (!profil) notFound();
  const supabase = await createClient();

  const { data: ex } = await supabase
    .from("exercices")
    .select("*, chapitres(*)")
    .eq("id", id)
    .maybeSingle();
  if (!ex) notFound();

  const chapitre = ex.chapitres as unknown as Chapitre | null;
  const matiere = matiereDe(chapitre ?? ex);
  const type = typeDe(ex);
  const interfaceLangue = (await getLocale()) as Locale;
  const langue = ex.langue as Locale;
  const estBilingue = Boolean(ex.enonce_trad?.trim());
  // Une ligne indice, solution ou point clé (contenu_trad est absent tant que la migration 5 n'est pas appliquée)
  const contenuBilingue = (l: { contenu: string; contenu_trad?: string | null }) =>
    bilingue(langue, l.contenu, l.contenu_trad);
  const exercice = {
    id: ex.id as string,
    titre: titreBilingue(ex),
    enonce: bilingue(langue, ex.enonce, ex.enonce_trad),
    enTete: [nomMatiere(matiere, interfaceLangue), type === "sujet" && t("sujet"), chapitre?.nom, `${ex.difficulte}/5`].filter(Boolean).join(" · "),
    calcul: Boolean(infosMatiere(matiere).calcul),
  };

  // Indices, solution, points clés : le RLS ne les renvoie à l'élève qu'après l'envoi du brouillon
  const chargerCorrection = () =>
    Promise.all([
      supabase.from("indices").select("*").eq("exercice_id", id).order("ordre"),
      supabase.from("solutions").select("*").eq("exercice_id", id).maybeSingle(),
      supabase.from("points_cles").select("*").eq("exercice_id", id).order("ordre"),
    ]);

  const conteneur = (contenu: React.ReactNode) => (
    <FournisseurVersion initiale={estBilingue ? interfaceLangue : langue} bilingue={estBilingue} matiere={matiere}>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10 print:p-0">
        <EnTete matiere={matiere} />
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">
            <TexteVersion texte={exercice.titre} />
          </h1>
          <div className="flex flex-wrap gap-3">
            <BasculeVersion />
            <BoutonImprimer />
            <Link href={`/${rubriqueDe(type)}?matiere=${matiere}`} className={boutonSecondaire}>
              {t("retourListe")}
            </Link>
          </div>
        </div>
        {contenu}
      </div>
    </FournisseurVersion>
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
              {e.auto_evaluation ? t(`eval_${e.auto_evaluation as AutoEvaluation}`) : e.envoyee_at ? t("envoyee") : t("enCours")}
            </Link>
          ))}
        </div>
        <FeuilleA4 enTete={<EnTeteFeuille titre={exercice.titre} infos={exercice.enTete} />}>
          <RenduVersion texte={exercice.enonce} />
        </FeuilleA4>
        <FeuilleA4>
          <h2 className="mb-4 font-bold">{t("solution")}</h2>
          {sol && <RenduVersion texte={contenuBilingue(sol)} />}
          {(indices?.length ?? 0) > 0 && (
            <>
              <h2 className="mb-2 mt-8 font-bold">{t("indices")}</h2>
              {indices!.map((i, k) => (
                <RenduVersion key={k} numero={k + 1} texte={contenuBilingue(i)} />
              ))}
            </>
          )}
          {(points?.length ?? 0) > 0 && (
            <>
              <h2 className="mb-2 mt-8 font-bold">{t("pointsCles")}</h2>
              {points!.map((p, k) => (
                <RenduVersion key={k} numero={k + 1} texte={contenuBilingue(p)} />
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
    .select("*")
    .eq("exercice_id", id)
    .eq("eleve_id", profil.id)
    .order("numero", { ascending: false });
  const derniere = (tentatives?.[0] as Tentative | undefined) ?? null;
  const nbTerminees = tentatives?.filter((x) => x.auto_evaluation).length ?? 0;

  const [photos, correction] = await Promise.all([
    derniere ? photosDesTentatives([derniere.id]) : Promise.resolve(new Map()),
    derniere?.envoyee_at ? chargerCorrection() : Promise.resolve(null),
  ]);

  const solution = correction?.[1].data;

  return conteneur(
    <FicheExercice
      eleveId={profil.id}
      exercice={exercice}
      tentative={derniere}
      photos={derniere ? (photos.get(derniere.id) ?? []) : []}
      indices={correction?.[0].data?.map(contenuBilingue) ?? []}
      solution={solution && (solution.contenu.trim() || solution.contenu_trad?.trim()) ? contenuBilingue(solution) : null}
      pointsCles={correction?.[2].data?.map(contenuBilingue) ?? []}
      revision={prochaineRevision((tentatives ?? []) as Essai[])}
      nbTentativesTerminees={nbTerminees}
    />,
  );
}
