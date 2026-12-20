import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { BadgeStatut, type Statut } from "@/components/BadgeStatut";
import { EnTete } from "@/components/EnTete";
import { Filtres } from "@/components/Filtres";
import { boutonPrincipal, carte } from "@/components/ui";
import { directionOf, type Locale } from "@/i18n/config";
import { getProfilCourant } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Chapitre } from "@/lib/types";

const STATUTS: Statut[] = ["nouveau", "en_cours", "reussi", "a_refaire"];
const UUID = /^[0-9a-f-]{36}$/i;

// Accueil = liste des exercices, filtrable par chapitre, difficulté et statut
export default async function Accueil({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const lire = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const valeurs = { chapitre: lire("chapitre"), difficulte: lire("difficulte"), statut: lire("statut") };

  const t = await getTranslations("Liste");
  const profil = await getProfilCourant();
  const supabase = await createClient();

  // Requête filtrée (le RLS ne renvoie à l'élève que les exercices publiés)
  let requete = supabase
    .from("exercices_avec_statut")
    .select("id, titre, chapitre_id, chapitre_nom, chapitre_ordre, difficulte, langue, publie, statut, created_at")
    .order("chapitre_ordre", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });
  if (valeurs.chapitre === "aucun") requete = requete.is("chapitre_id", null);
  else if (UUID.test(valeurs.chapitre)) requete = requete.eq("chapitre_id", valeurs.chapitre);
  if (/^[1-5]$/.test(valeurs.difficulte)) requete = requete.eq("difficulte", Number(valeurs.difficulte));
  if (STATUTS.includes(valeurs.statut as Statut)) requete = requete.eq("statut", valeurs.statut);

  const [{ data: exercices }, { data: chapitres }] = await Promise.all([
    requete,
    supabase.from("chapitres").select("id, nom, ordre").order("ordre").order("nom"),
  ]);
  const filtreActif = Boolean(valeurs.chapitre || valeurs.difficulte || valeurs.statut);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t("titre")}</h1>
        {profil?.role === "admin" && (
          <Link href="/admin/exercices/nouveau" className={boutonPrincipal}>
            {t("ajouter")}
          </Link>
        )}
      </div>

      <Filtres chapitres={(chapitres ?? []) as Chapitre[]} valeurs={valeurs} />

      {exercices && exercices.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {exercices.map((e) => (
            <li key={e.id}>
              <Link
                href={`/exercices/${e.id}`}
                className={`${carte} flex min-h-20 items-center justify-between gap-4 transition-colors hover:border-accent`}
              >
                <span className="flex min-w-0 flex-col gap-1">
                  <span
                    className="truncate text-lg font-semibold"
                    lang={e.langue}
                    dir={directionOf(e.langue as Locale)}
                  >
                    {e.titre}
                  </span>
                  <span className="text-sm text-muted">
                    {e.chapitre_nom ?? t("sansChapitre")} · {t("niveau", { n: e.difficulte })}
                    {profil?.role === "admin" && !e.publie && ` · ${t("nonPublie")}`}
                  </span>
                  <Etoiles n={e.difficulte} />
                </span>
                <BadgeStatut statut={e.statut as Statut} />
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
