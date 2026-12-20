import { getTranslations } from "next-intl/server";
import { BoutonImprimer } from "@/components/BoutonImprimer";
import { EnTete } from "@/components/EnTete";
import { FeuilleA4 } from "@/components/FeuilleA4";
import { RenduMath } from "@/components/RenduMath";
import { carte } from "@/components/ui";
import { getProfilCourant } from "@/lib/auth";
import { exempleArabe, exempleFrancais } from "@/lib/exemples";

// Page provisoire (réservée aux comptes connectés grâce au proxy) :
// elle montre le rendu des exercices. Elle sera remplacée par la liste des exercices (étape 7).
export default async function Home() {
  const t = await getTranslations("Accueil");
  const profil = await getProfilCourant();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10 print:p-0">
      <div className="no-print flex flex-col gap-6">
        <EnTete />
        <section className={`${carte} flex flex-wrap items-center justify-between gap-4`}>
          <div>
            <h1 className="text-xl font-semibold">{t("bonjour", { nom: profil?.nom ?? "" })}</h1>
            <p className="mt-1 text-muted">{t("bientot")}</p>
          </div>
          <BoutonImprimer />
        </section>
      </div>

      {/* Exercice en arabe : droite à gauche, formules de gauche à droite */}
      <FeuilleA4
        enTete={
          <div lang="ar" dir="rtl" className="flex justify-between gap-4 text-sm">
            <span>الدوال · الصعوبة 2</span>
            <span>MathEssai</span>
          </div>
        }
      >
        <RenduMath contenu={exempleArabe} langue="ar" />
      </FeuilleA4>

      {/* Exercice en français, quelle que soit la langue de l'interface */}
      <FeuilleA4
        enTete={
          <div className="flex justify-between gap-4 text-sm">
            <span>Suites · Difficulté 3</span>
            <span>MathEssai</span>
          </div>
        }
      >
        <RenduMath contenu={exempleFrancais} langue="fr" />
      </FeuilleA4>
    </div>
  );
}
