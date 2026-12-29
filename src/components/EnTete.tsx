import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { deconnexion } from "@/app/actions/auth";
import { getProfilCourant } from "@/lib/auth";
import type { CodeMatiere } from "@/lib/matieres";
import { LanguageToggle } from "./LanguageToggle";
import { NavMatieres } from "./NavMatieres";
import { ThemeToggle } from "./ThemeToggle";

const LIENS_ADMIN = [
  ["/admin/suivi", "suivi"],
  ["/admin/exercices", "exercices"],
  ["/admin/tentatives", "tentatives"],
  ["/admin/statistiques", "statistiques"],
  ["/admin/comptes", "comptes"],
] as const;
const LIENS_ELEVE = [
  ["/", "accueil"],
  ["/exercices", "exercices"],
  ["/examens", "examens"],
  ["/notes", "notes"],
] as const;

// matiere : celle de l'exercice affiché (sinon la barre des matières suit ?matiere=...)
// En-tête commun : nom du site, compte connecté, langue, thème, déconnexion, puis choix de la matière
export async function EnTete({ matiere }: { matiere?: CodeMatiere }) {
  const t = await getTranslations("EnTete");
  const profil = await getProfilCourant();

  return (
    <>
      <header className="no-print flex flex-wrap items-center justify-between gap-4">
        <Link href="/" className="text-2xl font-bold tracking-tight sm:text-3xl" style={{ fontFamily: "var(--font-display)" }}>
          MathEssai
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          {profil && (
            <span className="text-sm text-muted">
              {profil.nom || t("sansNom")} · {t(profil.role)}
            </span>
          )}
          {profil && (
            <nav className="flex flex-wrap gap-2">
              {(profil.role === "admin" ? LIENS_ADMIN : LIENS_ELEVE).map(([href, cle]) => (
                <Link
                  key={href}
                  href={href}
                  className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:border-accent"
                >
                  {t(cle)}
                </Link>
              ))}
            </nav>
          )}
          <LanguageToggle />
          <ThemeToggle />
          {profil && (
            <form action={deconnexion}>
              <button
                type="submit"
                className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:border-accent"
              >
                {t("deconnexion")}
              </button>
            </form>
          )}
        </div>
      </header>
      {profil && <NavMatieres matiere={matiere} admin={profil.role === "admin"} />}
    </>
  );
}
