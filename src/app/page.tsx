import { getTranslations } from "next-intl/server";
import { BlocExercice } from "@/components/BlocExercice";
import { EnTete } from "@/components/EnTete";
import { boutonPrincipal, boutonSecondaire, carte } from "@/components/ui";
import { getProfilCourant } from "@/lib/auth";

// Page provisoire (réservée aux comptes connectés grâce au proxy).
// Elle sera remplacée par la liste des exercices (étape 7).
export default async function Home() {
  const t = await getTranslations("Accueil");
  const profil = await getProfilCourant();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />

      <section className={carte}>
        <h1 className="text-xl font-semibold">{t("bonjour", { nom: profil?.nom ?? "" })}</h1>
        <p className="mt-2 text-muted">{t("bientot")}</p>
      </section>

      {/* Carte d'interface : suit la langue de l'interface */}
      <section className={carte}>
        <p className="text-sm font-medium text-muted">{t("demoChapitre", { difficulte: 2 })}</p>
        <h2 className="mt-2 text-xl font-semibold">{t("demoTitre")}</h2>
        <p className="mt-3 leading-relaxed">{t("demoTexte")}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" className={boutonPrincipal}>
            {t("commencer")}
          </button>
          <button type="button" className={boutonSecondaire}>
            {t("historique")}
          </button>
        </div>
      </section>

      {/* Contenus d'exercice : suivent la langue de l'exercice, quelle que soit l'interface */}
      <section className={carte}>
        <p className="text-sm font-medium text-muted">{t("exerciceEnArabe")}</p>
        <div className="mt-3">
          <BlocExercice langue="ar">
            <p>
              لتكن الدالة f المعرفة على المجال [0, 5] بـ: <span dir="ltr">f(x) = x² − 4x + 3</span>.
              ادرس تغيرات الدالة f.
            </p>
          </BlocExercice>
        </div>
      </section>

      <section className={carte}>
        <p className="text-sm font-medium text-muted">{t("exerciceEnFrancais")}</p>
        <div className="mt-3">
          <BlocExercice langue="fr">
            <p>
              Soit f la fonction définie sur [0, 5] par <span dir="ltr">f(x) = x² − 4x + 3</span>.
              Étudier les variations de f.
            </p>
          </BlocExercice>
        </div>
      </section>
    </div>
  );
}
