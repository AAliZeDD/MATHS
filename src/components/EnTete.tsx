import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { deconnexion } from "@/app/actions/auth";
import { getProfilCourant } from "@/lib/auth";
import { LanguageToggle } from "./LanguageToggle";
import { ThemeToggle } from "./ThemeToggle";

// En-tête commun : nom du site, compte connecté, langue, thème, déconnexion
export async function EnTete() {
  const t = await getTranslations("EnTete");
  const profil = await getProfilCourant();

  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <Link href="/" className="text-2xl font-bold tracking-tight sm:text-3xl" style={{ fontFamily: "var(--font-display)" }}>
        MathEssai
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        {profil && (
          <span className="text-sm text-muted">
            {profil.nom || t("sansNom")} · {t(profil.role)}
          </span>
        )}
        {profil?.role === "admin" && (
          <Link
            href="/admin/comptes"
            className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:border-accent"
          >
            {t("comptes")}
          </Link>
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
  );
}
