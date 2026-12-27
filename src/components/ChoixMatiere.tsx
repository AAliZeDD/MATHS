import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import type { Locale } from "@/i18n/config";
import { MATIERES, type CodeMatiere } from "@/lib/matieres";

// Boutons pour passer d'une matière à l'autre (?matiere=...). « Toutes » : seulement si toutes = true.
export async function ChoixMatiere({
  base,
  active,
  toutes = false,
  params = {},
}: {
  base: string;
  active: CodeMatiere | null;
  toutes?: boolean;
  params?: Record<string, string>; // autres paramètres d'URL à garder
}) {
  const t = await getTranslations("Matieres");
  const langue = (await getLocale()) as Locale;
  const lien = (code: CodeMatiere | null) => {
    const qs = new URLSearchParams({ ...params, ...(code && { matiere: code }) }).toString();
    return qs ? `${base}?${qs}` : base;
  };
  const choix = [
    ...(toutes ? [{ code: null, nom: t("toutes") }] : []),
    ...MATIERES.map((m) => ({ code: m.code, nom: m[langue] })),
  ];

  return (
    <nav aria-label={t("choisir")} className="flex flex-wrap gap-2">
      {choix.map(({ code, nom }) => (
        <Link
          key={code ?? "toutes"}
          href={lien(code)}
          aria-current={code === active ? "page" : undefined}
          className={`inline-flex min-h-11 items-center rounded-xl border px-3 text-sm font-semibold ${
            code === active ? "border-accent bg-accent text-on-accent" : "border-border hover:border-accent"
          }`}
        >
          {nom}
        </Link>
      ))}
    </nav>
  );
}
