import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { BadgeStatut, type Statut } from "@/components/BadgeStatut";
import { ChoixMatiere } from "@/components/ChoixMatiere";
import { EnTete } from "@/components/EnTete";
import { Filtres } from "@/components/Filtres";
import { TitreExercice } from "@/components/TitreExercice";
import { boutonPrincipal, carte } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { getProfilCourant } from "@/lib/auth";
import type { LigneExercice } from "@/lib/bilingue";
import { estMatiere, matiereDe, nomMatiere, trierParMatiere, type CodeMatiere } from "@/lib/matieres";
import { createClient } from "@/lib/supabase/server";
import { toutLire } from "@/lib/toutLire";
import type { Chapitre } from "@/lib/types";

const STATUTS: Statut[] = ["nouveau", "en_cours", "reussi", "a_refaire"];
const UUID = /^[0-9a-f-]{36}$/i;

type LigneListe = LigneExercice & {
  id: string;
  matiere?: string | null;
  chapitre_nom: string | null;
  difficulte: number;
  publie: boolean;
  bilingue?: boolean;
  statut: Statut;
};

// Liste des exercices, filtrable par matière, chapitre, difficulté et statut
export default async function PageExercices({ searchParams }: PageProps<"/exercices">) {
  const sp = await searchParams;
  const lire = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const matiere = estMatiere(lire("matiere")) ? (lire("matiere") as CodeMatiere) : null;
  const valeurs = { chapitre: lire("chapitre"), difficulte: lire("difficulte"), statut: lire("statut") };

  const t = await getTranslations("Liste");
  const langue = (await getLocale()) as Locale;
  const profil = await getProfilCourant();
  const supabase = await createClient();

  // Le RLS ne renvoie à l'élève que les exercices publiés
  const [exercices, { data: chapitres }] = await Promise.all([
    toutLire<LigneListe>((de, a) => {
      let requete = supabase.from("exercices_avec_statut").select("*"); // les colonnes dépendent des migrations 5 et 6
      if (valeurs.chapitre === "aucun") requete = requete.is("chapitre_id", null);
      else if (UUID.test(valeurs.chapitre)) requete = requete.eq("chapitre_id", valeurs.chapitre);
      if (/^[1-5]$/.test(valeurs.difficulte)) requete = requete.eq("difficulte", Number(valeurs.difficulte));
      if (STATUTS.includes(valeurs.statut as Statut)) requete = requete.eq("statut", valeurs.statut);
      return requete
        .order("chapitre_ordre", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true })
        .order("id")
        .range(de, a);
    }),
    supabase.from("chapitres").select("*").order("ordre").order("nom"),
  ]);
  // La matière se filtre ici et non en base : la colonne n'existe qu'après la migration 6
  const lignes = trierParMatiere(exercices).filter((e) => !matiere || matiereDe(e) === matiere);
  const chapitresProposes = trierParMatiere((chapitres ?? []) as Chapitre[]).filter(
    (c) => !matiere || matiereDe(c) === matiere,
  );
  const filtreActif = Boolean(matiere || valeurs.chapitre || valeurs.difficulte || valeurs.statut);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t("titre")}</h1>
        {profil?.role === "admin" && (
          <Link href={`/admin/exercices/nouveau${matiere ? `?matiere=${matiere}` : ""}`} className={boutonPrincipal}>
            {t("ajouter")}
          </Link>
        )}
      </div>

      <ChoixMatiere base="/exercices" active={matiere} toutes />
      <Filtres chapitres={chapitresProposes} matiere={matiere} valeurs={valeurs} />

      {lignes.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {lignes.map((e) => (
            <li key={e.id}>
              <Link
                href={`/exercices/${e.id}`}
                className={`${carte} flex min-h-20 items-center justify-between gap-4 transition-colors hover:border-accent`}
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <TitreExercice exercice={e} className="truncate text-lg font-semibold" />
                  <span className="text-sm text-muted">
                    {!matiere && `${nomMatiere(matiereDe(e), langue)} · `}
                    {e.chapitre_nom ?? t("sansChapitre")} · {t("niveau", { n: e.difficulte })}
                    {e.bilingue && ` · ${t("bilingue")}`}
                    {profil?.role === "admin" && !e.publie && ` · ${t("nonPublie")}`}
                  </span>
                  <Etoiles n={e.difficulte} />
                </span>
                <BadgeStatut statut={e.statut} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className={`${carte} text-muted`}>{filtreActif ? t("aucunFiltre") : t("aucun")}</p>
      )}
    </div>
  );
}

// Difficulté sous forme de 5 points (sans emoji)
function Etoiles({ n }: { n: number }) {
  return (
    <span className="flex gap-1" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((k) => (
        <span key={k} className={`size-2 rounded-full ${k <= n ? "bg-accent" : "bg-border"}`} />
      ))}
    </span>
  );
}
