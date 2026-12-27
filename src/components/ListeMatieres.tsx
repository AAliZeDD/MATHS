"use client";

import { ChevronDown } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { couleurMatiere, IconeMatiere, styleMatiere } from "@/components/IconeMatiere";
import type { Locale } from "@/i18n/config";
import { MATIERES, type CodeMatiere, type ResumeMatiere } from "@/lib/matieres";
import { RUBRIQUES } from "@/lib/rubriques";

const grandEcran = () => window.matchMedia("(min-width: 48rem)").matches;

/**
 * Les matières en liste verticale, un bloc coloré par matière.
 *   - à la souris : survoler un bloc montre ses chapitres à côté, cliquer choisit la matière
 *   - au doigt ou au clavier : le bloc ouvre ou ferme ses chapitres
 */
export function ListeMatieres({
  resumes,
  choisie,
  admin,
  lien,
  fermer,
}: {
  resumes: ResumeMatiere[] | "erreur" | null; // null : en cours de lecture
  choisie: CodeMatiere | null;
  admin: boolean;
  lien: (code: CodeMatiere) => string;
  fermer: () => void;
}) {
  const t = useTranslations("Matieres");
  const tr = useTranslations("Rubriques");
  const langue = useLocale() as Locale;
  const router = useRouter();
  const [ouverte, setOuverte] = useState<CodeMatiere | null>(choisie);
  const attente = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pointeur = useRef("");
  useEffect(() => () => clearTimeout(attente.current), []);

  return (
    <ul className="flex flex-col gap-1.5 md:min-h-0 md:flex-1">
      {MATIERES.map((m, i) => {
        const active = ouverte === m.code;
        const resume = Array.isArray(resumes) ? resumes.find((r) => r.code === m.code) : undefined;
        const grise = choisie !== null && choisie !== m.code && !active;
        return (
          <li
            key={m.code}
            style={styleMatiere(m.code)}
            className={`${couleurMatiere(grise)} md:relative md:max-h-16 md:min-h-0 md:flex-1`}
          >
            <button
              type="button"
              aria-expanded={active}
              aria-controls={`chapitres-${m.code}`}
              onPointerDown={(e) => {
                pointeur.current = e.pointerType;
              }}
              onClick={(e) => {
                clearTimeout(attente.current);
                // e.detail vaut 0 quand le clic vient du clavier
                if (e.detail > 0 && pointeur.current === "mouse" && grandEcran()) {
                  router.push(lien(m.code));
                  fermer();
                } else setOuverte(active ? null : m.code);
              }}
              onPointerEnter={(e) => {
                if (e.pointerType !== "mouse" || !grandEcran()) return;
                // Court délai : traverser un bloc en passant ne change pas les chapitres affichés
                attente.current = setTimeout(() => setOuverte(m.code), 100);
              }}
              onPointerLeave={() => clearTimeout(attente.current)}
              className={`flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 bg-[color-mix(in_srgb,var(--m)_16%,var(--card))] px-2 py-1 text-start transition-colors hover:border-[var(--m)] md:h-full md:min-h-0 ${
                active || choisie === m.code ? "border-[var(--m)]" : "border-transparent"
              }`}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--m)] text-[var(--sur-matiere)]">
                <IconeMatiere code={m.code} className="size-5" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col leading-tight">
                <span className="truncate font-semibold">{m[langue]}</span>
                <span className="truncate text-xs text-text/80">
                  {t("coef", { n: m.coefficient })}
                  {resume &&
                    ` · ${resume.exercices.total > 0
                          ? t("avancement", { n: resume.exercices.reussis, total: resume.exercices.total })
                          : t("vide")}`}
                </span>
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`size-5 shrink-0 transition-transform md:-rotate-90 md:rtl:rotate-90 ${active ? "rotate-180" : ""}`}
              />
            </button>

            {/* Moitié haute de la liste : le panneau descend ; moitié basse : il monte, pour rester à côté du bloc */}
            {active && (
              <div
                id={`chapitres-${m.code}`}
                className={`mt-1.5 rounded-2xl border-2 border-[var(--m)] bg-card p-3 md:absolute md:start-full md:ms-4 md:mt-0 md:max-h-[50vh] md:w-80 md:overflow-y-auto md:shadow-xl ${
                  i < MATIERES.length / 2 ? "md:top-0" : "md:bottom-0"
                }`}
              >
                <ul className="mb-2 grid grid-cols-3 gap-1.5">
                  {RUBRIQUES.map((r) => (
                    <li key={r}>
                      <Link
                        href={`${admin ? "/admin" : ""}/${r}?matiere=${m.code}`}
                        onClick={fermer}
                        className="flex h-full min-h-14 flex-col items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--m)_16%,var(--card))] px-1 py-1.5 text-center text-xs font-semibold hover:outline-2 hover:outline-[var(--m)]"
                      >
                        <span className="text-lg leading-tight">
                          {resume ? (r === "lecons" ? resume.lecons : resume[r].total) : "…"}
                        </span>
                        {tr(r)}
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="px-2 pb-1 text-sm font-semibold">{t("chapitresDe", { matiere: m[langue] })}</p>
                {resume && resume.chapitres.length > 0 ? (
                  <ul>
                    {resume.chapitres.map((c) => (
                      <li key={c.id ?? "aucun"}>
                        <Link
                          href={`/exercices?matiere=${m.code}&chapitre=${c.id ?? "aucun"}`}
                          onClick={fermer}
                          className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-2 py-1.5 hover:bg-[color-mix(in_srgb,var(--m)_16%,var(--card))]"
                        >
                          <bdi>{c.nom ?? t("sansChapitre")}</bdi>
                          <bdi dir="ltr" className="shrink-0 text-sm text-muted">
                            {c.reussis} / {c.total}
                          </bdi>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-2 py-2 text-sm text-muted">
                    {resume ? t("aucunChapitre") : resumes === "erreur" ? t("erreurListe") : t("chargement")}
                  </p>
                )}
                {admin && (
                  <Link
                    href={`/admin/chapitres?matiere=${m.code}`}
                    onClick={fermer}
                    className="mt-1 flex min-h-11 items-center border-t border-border px-2 text-sm font-semibold underline underline-offset-4"
                  >
                    {t("gererChapitres")}
                  </Link>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
