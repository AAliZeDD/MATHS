"use client";

import { ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IconeMatiere, styleMatiere } from "@/components/IconeMatiere";
import type { Locale } from "@/i18n/config";
import { infosMatiere, type CodeMatiere, type ResumeMatiere } from "@/lib/matieres";

const grandEcran = () => window.matchMedia("(min-width: 48rem)").matches;

/**
 * Les matières en liste verticale, un bloc coloré par matière.
 *   - téléphone : toucher un bloc ouvre ses chapitres juste en dessous
 *   - ordinateur : survoler ou cliquer un bloc montre ses chapitres à côté (la liste ne bouge pas)
 */
export function BlocsMatieres({ matieres, admin = false }: { matieres: ResumeMatiere[]; admin?: boolean }) {
  const t = useTranslations("Matieres");
  const langue = useLocale() as Locale;
  const [ouverte, setOuverte] = useState<CodeMatiere | null>(null);
  const attente = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(attente.current), []);

  return (
    <ul className="relative flex flex-col gap-2 md:w-1/2 md:pe-2">
      {matieres.map((m, i) => {
        const { coefficient, [langue]: nom } = infosMatiere(m.code);
        const active = ouverte === m.code;
        // Rien de choisi : sur ordinateur, on montre la première matière
        const visible = active ? "" : ouverte === null && i === 0 ? "hidden md:block" : "hidden";
        const lignes = m.chapitres.map((c) => ({ ...c, nom: c.nom ?? t("sansChapitre") }));
        return (
          <li key={m.code} style={styleMatiere(m.code)} className="md:relative">
            <button
              type="button"
              aria-expanded={active}
              aria-controls={`chapitres-${m.code}`}
              onClick={() => {
                clearTimeout(attente.current);
                setOuverte(active && !grandEcran() ? null : m.code);
              }}
              onPointerEnter={(e) => {
                if (e.pointerType !== "mouse" || !grandEcran()) return;
                // Court délai : traverser un bloc en passant ne change pas les chapitres affichés
                attente.current = setTimeout(() => setOuverte(m.code), 100);
              }}
              onPointerLeave={() => clearTimeout(attente.current)}
              className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 bg-[color-mix(in_srgb,var(--m)_16%,var(--card))] p-2.5 text-start transition-colors hover:border-[var(--m)] ${
                active ? "border-[var(--m)]" : "border-transparent"
              }`}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[var(--m)] text-[var(--sur-matiere)]">
                <IconeMatiere code={m.code} className="size-6" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold">{nom}</span>
                <span className="text-sm text-text/80">
                  {t("coefficient", { n: coefficient })} ·{" "}
                  {m.total > 0 ? t("avancement", { n: m.reussis, total: m.total }) : t("vide")}
                </span>
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`size-5 shrink-0 transition-transform md:-rotate-90 md:rtl:rotate-90 ${active ? "rotate-180" : ""}`}
              />
            </button>

            {/* Moitié haute de la liste : le panneau descend ; moitié basse : il monte, pour rester à côté du bloc */}
            <div
              id={`chapitres-${m.code}`}
              className={`${visible} mt-2 rounded-2xl border-2 border-[var(--m)] bg-card p-3 md:absolute md:start-full md:z-10 md:ms-4 md:mt-0 md:max-h-96 md:w-full md:overflow-y-auto ${
                i < matieres.length / 2 ? "md:top-0" : "md:bottom-0"
              }`}
            >
              <p className="px-2 pb-1 text-sm font-semibold">{t("chapitresDe", { matiere: nom })}</p>
              {lignes.length > 0 ? (
                <ul>
                  {lignes.map((c) => (
                    <li key={c.id ?? "aucun"}>
                      <Link
                        href={`/exercices?matiere=${m.code}&chapitre=${c.id ?? "aucun"}`}
                        className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-2 py-1.5 hover:bg-[color-mix(in_srgb,var(--m)_16%,var(--card))]"
                      >
                        <bdi>{c.nom}</bdi>
                        <span className="shrink-0 text-sm text-muted">
                          <bdi dir="ltr">
                            {c.reussis} / {c.total}
                          </bdi>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-2 py-2 text-sm text-muted">{t("aucunChapitre")}</p>
              )}
              <div className="mt-1 flex flex-wrap gap-x-4 border-t border-border pt-1">
                <Link
                  href={`${admin ? "/admin/exercices" : "/exercices"}?matiere=${m.code}`}
                  className="inline-flex min-h-11 items-center px-2 text-sm font-semibold underline underline-offset-4"
                >
                  {t("tousLesExercices")}
                </Link>
                {admin && (
                  <Link
                    href={`/admin/chapitres?matiere=${m.code}`}
                    className="inline-flex min-h-11 items-center px-2 text-sm font-semibold underline underline-offset-4"
                  >
                    {t("gererChapitres")}
                  </Link>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
