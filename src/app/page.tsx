import { ThemeToggle } from "@/components/ThemeToggle";

// Page provisoire de l'étape 1 : elle sert à vérifier les thèmes et les polices.
// Elle sera remplacée par la liste des exercices (étape 7).
export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">MathEssai</h1>
        <ThemeToggle />
      </header>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <p className="text-sm font-medium text-muted">Chapitre exemple · Difficulté 2</p>
        <h2 className="mt-2 text-xl font-semibold">Exercice de démonstration</h2>
        <p className="mt-3 leading-relaxed">
          Essaie d&apos;abord l&apos;exercice sur ton brouillon. Les indices et la solution
          s&apos;ouvriront une fois ton brouillon envoyé.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            className="min-h-11 rounded-xl bg-accent px-5 font-semibold text-on-accent transition-opacity hover:opacity-90"
          >
            Commencer
          </button>
          <button
            type="button"
            className="min-h-11 rounded-xl border border-border px-5 font-semibold transition-colors hover:border-accent"
          >
            Historique
          </button>
        </div>
      </section>

      <section lang="ar" dir="rtl" className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="text-xl font-semibold">تمرين تجريبي</h2>
        <p className="mt-3 leading-relaxed">
          حاول حل التمرين في المسودة أولاً، ثم أرسلها لتظهر لك التلميحات والحل.
        </p>
      </section>
    </div>
  );
}
