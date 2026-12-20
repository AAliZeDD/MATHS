import { getTranslations } from "next-intl/server";
import { BlocExercice } from "@/components/BlocExercice";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ThemeToggle } from "@/components/ThemeToggle";

// Page provisoire : elle sert à vérifier thèmes, polices et langues.
// Elle sera remplacée par la liste des exercices (étape 7).
export default async function Home() {
  const t = await getTranslations("Accueil");
  const tc = await getTranslations("Commun");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{tc("nomSite")}</h1>
        <div className="flex items-center gap-3">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      {/* Carte d'interface : suit la langue de l'interface */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <p className="text-sm font-medium text-muted">{t("demoChapitre", { difficulte: 2 })}</p>
        <h2 className="mt-2 text-xl font-semibold">{t("demoTitre")}</h2>
        <p className="mt-3 leading-relaxed">{t("demoTexte")}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            className="min-h-11 rounded-xl bg-accent px-5 font-semibold text-on-accent transition-opacity hover:opacity-90"
          >
            {t("commencer")}
          </button>
          <button
            type="button"
            className="min-h-11 rounded-xl border border-border px-5 font-semibold transition-colors hover:border-accent"
          >
            {t("historique")}
          </button>
        </div>
      </section>

      {/* Contenus d'exercice : suivent la langue de l'exercice, quelle que soit l'interface */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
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

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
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
