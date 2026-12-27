import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BoutonImprimer } from "@/components/BoutonImprimer";
import { EnTete } from "@/components/EnTete";
import { FeuilleA4 } from "@/components/FeuilleA4";
import { boutonPrincipal, boutonSecondaire } from "@/components/ui";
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
import type { LigneLecon } from "@/lib/lecons";
import { matiereDe, nomMatiere } from "@/lib/matieres";
import { createClient } from "@/lib/supabase/server";

// Une leçon : lecture libre (rien à débloquer), puis les exercices du même chapitre
export default async function PageLecon({ params }: PageProps<"/lecons/[id]">) {
  const { id } = await params;
  const t = await getTranslations("Lecons");
  const interfaceLangue = (await getLocale()) as Locale;
  const supabase = await createClient();
  const { data } = await supabase.from("lecons").select("*, chapitres(*)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const lecon = data as unknown as LigneLecon;
  const admin = (await getProfilCourant())?.role === "admin";
  const matiere = matiereDe(lecon.chapitres ?? lecon);
  const estBilingue = Boolean(lecon.contenu_trad?.trim());
  const titre = titreBilingue(lecon);

  return (
    <FournisseurVersion
      initiale={estBilingue ? interfaceLangue : lecon.langue}
      bilingue={estBilingue}
      matiere={matiere}
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10 print:p-0">
        <EnTete matiere={matiere} />
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">
            <TexteVersion texte={titre} />
          </h1>
          <div className="flex flex-wrap gap-3">
            <BasculeVersion />
            <BoutonImprimer />
            {admin && (
              <Link href={`/admin/lecons/${id}`} className={boutonSecondaire}>
                {t("modifier")}
              </Link>
            )}
            <Link href={`/lecons?matiere=${matiere}`} className={boutonSecondaire}>
              {t("retour")}
            </Link>
          </div>
        </div>
        <FeuilleA4
          enTete={
            <EnTeteFeuille
              titre={titre}
              infos={[nomMatiere(matiere, interfaceLangue), lecon.chapitres?.nom].filter(Boolean).join(" · ")}
            />
          }
        >
          <RenduVersion texte={bilingue(lecon.langue, lecon.contenu, lecon.contenu_trad)} />
        </FeuilleA4>
        <Link
          href={`/exercices?matiere=${matiere}${lecon.chapitre_id ? `&chapitre=${lecon.chapitre_id}` : ""}`}
          className={`${boutonPrincipal} no-print self-start`}
        >
          {lecon.chapitre_id ? t("exercicesChapitre") : t("exercicesMatiere")}
        </Link>
      </div>
    </FournisseurVersion>
  );
}
