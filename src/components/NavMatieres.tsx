"use client";

import { LayoutGrid, Menu, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { couleurMatiere, IconeMatiere, styleMatiere } from "@/components/IconeMatiere";
import { ListeMatieres } from "@/components/ListeMatieres";
import type { Locale } from "@/i18n/config";
import { estMatiere, MATIERE_PAR_DEFAUT, MATIERES, type CodeMatiere, type ResumeMatiere } from "@/lib/matieres";
import { RUBRIQUES } from "@/lib/rubriques";

// Pages qui se filtrent avec ?matiere=... : la barre y change la matière sans quitter la page
const PAGES_FILTREES = [
  ...RUBRIQUES.flatMap((r) => [`/${r}`, `/admin/${r}`]),
  "/admin/chapitres",
  "/admin/statistiques",
];

/**
 * Choix de la matière, sur toutes les pages : une barre en haut, et une liste avec les chapitres sur le côté.
 * La liste s'ouvre en survolant (ou en touchant) la bande colorée au bord de l'écran, ou avec le bouton
 * « Liste » de la barre sur téléphone. Quand une matière est choisie, les autres sont grises.
 */
export function NavMatieres({ matiere, admin }: { matiere?: CodeMatiere; admin: boolean }) {
  const t = useTranslations("Matieres");
  const langue = useLocale() as Locale;
  const chemin = usePathname();
  const recherche = useSearchParams();
  const barre = useRef<HTMLElement>(null);
  const attente = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [ouvert, setOuvert] = useState(false);
  const [resumes, setResumes] = useState<ResumeMatiere[] | "erreur" | null>(null);

  const filtree = PAGES_FILTREES.includes(chemin);
  const demandee = recherche.get("matiere");
  const choisie =
    matiere ?? (estMatiere(demandee) ? demandee : chemin === "/admin/chapitres" ? MATIERE_PAR_DEFAUT : null);

  const lien = (code: CodeMatiere | null) => {
    // Les chapitres se gèrent matière par matière : « Toutes » y ramène aux exercices
    // Depuis une leçon, on reste dans les leçons ; sinon on va aux exercices
    const rubrique = /^(\/admin)?\/lecons(\/|$)/.test(chemin) ? "lecons" : "exercices";
    const base = filtree && (code || chemin !== "/admin/chapitres") ? chemin : `${admin ? "/admin" : ""}/${rubrique}`;
    const params = new URLSearchParams();
    const eleve = base === "/admin/statistiques" && recherche.get("eleve");
    if (eleve) params.set("eleve", eleve);
    if (code) params.set("matiere", code);
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  };

  function ouvrir() {
    clearTimeout(attente.current);
    if (ouvert) return;
    setOuvert(true);
    fetch("/api/matieres")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((lus: ResumeMatiere[]) => setResumes(lus))
      .catch(() => setResumes((avant) => (Array.isArray(avant) ? avant : "erreur")));
  }
  function fermer() {
    clearTimeout(attente.current);
    setOuvert(false);
  }

  useEffect(() => () => clearTimeout(attente.current), []);
  useEffect(() => {
    if (!ouvert) return;
    const touche = (e: KeyboardEvent) => e.key === "Escape" && setOuvert(false);
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [ouvert]);
  // Sur téléphone la barre défile : on amène la matière choisie au milieu
  useEffect(() => {
    const nav = barre.current;
    const el = nav?.querySelector<HTMLElement>("[aria-current]");
    if (!nav || !el) return;
    const [a, b] = [nav.getBoundingClientRect(), el.getBoundingClientRect()];
    nav.scrollBy({ left: b.left + b.width / 2 - (a.left + a.width / 2) });
  }, [choisie]);

  const case_ =
    "flex w-16 shrink-0 flex-col items-center gap-1 rounded-xl py-1.5 text-center text-xs font-semibold md:w-auto md:min-w-0 md:flex-1";
  const pastille = "flex size-10 items-center justify-center rounded-xl transition-colors";

  return (
    <>
      <nav ref={barre} aria-label={t("choisir")} className="no-print flex gap-1 overflow-x-auto pb-1 md:overflow-visible">
        <button type="button" onClick={ouvrir} aria-expanded={ouvert} className={`${case_} md:hidden`}>
          <span className={`${pastille} border border-border bg-card`}>
            <Menu className="size-5" aria-hidden="true" />
          </span>
          {t("liste")}
        </button>
        <Link href={lien(null)} aria-current={filtree && !choisie ? "page" : undefined} className={`${case_} group`}>
          <span
            className={`${pastille} ${
              filtree && !choisie ? "bg-accent text-on-accent" : "border border-border bg-card group-hover:border-accent"
            }`}
          >
            <LayoutGrid className="size-5" aria-hidden="true" />
          </span>
          {t("toutes")}
        </Link>
        {MATIERES.map((m) => {
          const grise = choisie !== null && choisie !== m.code;
          return (
            <Link
              key={m.code}
              href={lien(m.code)}
              title={m[langue]}
              aria-label={m[langue]}
              aria-current={choisie === m.code ? "page" : undefined}
              style={styleMatiere(m.code)}
              className={`${case_} ${couleurMatiere(grise)} transition-colors ${grise ? "text-muted hover:text-text" : ""} ${
                choisie === m.code ? "bg-[color-mix(in_srgb,var(--m)_20%,var(--card))]" : ""
              }`}
            >
              <span className={`${pastille} bg-[var(--m)] text-[var(--sur-matiere)]`}>
                <IconeMatiere code={m.code} className="size-6" />
              </span>
              {m.court[langue]}
            </Link>
          );
        })}
      </nav>

      {ouvert && <div className="no-print fixed inset-0 z-30 bg-black/40 md:hidden" onClick={fermer} aria-hidden="true" />}
      <div
        className="no-print fixed inset-y-0 start-0 z-40 flex"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") ouvrir();
        }}
        // Si la souris était déjà sur la bande au chargement de la page, « enter » n'arrive jamais
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" && !ouvert) ouvrir();
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") attente.current = setTimeout(() => setOuvert(false), 300);
        }}
      >
        {ouvert ? (
          <aside
            aria-label={t("mesMatieres")}
            className="flex w-80 max-w-[85vw] flex-col gap-2 overflow-y-auto border-e border-border bg-bg p-3 shadow-xl md:overflow-visible"
          >
            <div className="flex items-center justify-between">
              <p className="px-1 text-lg font-bold">{t("mesMatieres")}</p>
              <button
                type="button"
                onClick={fermer}
                aria-label={t("fermer")}
                className="flex size-11 items-center justify-center rounded-xl hover:text-accent"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <ListeMatieres resumes={resumes} choisie={choisie} admin={admin} lien={lien} fermer={fermer} />
          </aside>
        ) : (
          // Bande colorée au bord de l'écran : la survoler, la toucher ou l'activer au clavier ouvre la liste
          <button
            type="button"
            onClick={ouvrir}
            aria-label={t("ouvrirListe")}
            className="hidden w-3 flex-col justify-center gap-1 md:flex"
          >
            {MATIERES.map((m) => (
              <span
                key={m.code}
                style={styleMatiere(m.code)}
                className={`${couleurMatiere(choisie !== null && choisie !== m.code)} h-8 w-2 rounded-e bg-[var(--m)]`}
              />
            ))}
          </button>
        )}
      </div>
    </>
  );
}
