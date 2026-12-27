import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { IconeMatiere, styleMatiere } from "@/components/IconeMatiere";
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
          style={code ? styleMatiere(code) : undefined}
          className={`inline-flex min-h-11 items-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold ${
            !code
              ? code === active
                ? "border-accent bg-accent text-on-accent"
                : "border-border hover:border-accent"
              : `bg-[color-mix(in_srgb,var(--m)_16%,var(--card))] hover:border-[var(--m)] ${
                  code === active ? "border-[var(--m)]" : "border-transparent"
                }`
          }`}
        >
          {code && <IconeMatiere code={code} className="size-5 shrink-0 text-[var(--m)]" />}
          {nom}
        </Link>
      ))}
    </nav>
  );
}
