"use client";

import { useTranslations } from "next-intl";
import { createContext, useContext, useState, type ReactNode } from "react";
import { directionOf, type Locale } from "@/i18n/config";
import { enLangue, type TexteBilingue } from "@/lib/bilingue";
import { nomLangue, type CodeMatiere } from "@/lib/matieres";
import { RenduMath } from "./RenduMath";

const Version = createContext<{
  langue: Locale;
  bilingue: boolean;
  matiere: CodeMatiere;
  choisir: (l: Locale) => void;
} | null>(null);

function useVersion() {
  const version = useContext(Version);
  if (!version) throw new Error("FournisseurVersion manquant");
  return version;
}

// Entoure une page d'exercice et garde la langue de lecture choisie (indépendante de l'interface)
export function FournisseurVersion({
  initiale,
  bilingue,
  matiere,
  children,
}: {
  initiale: Locale;
  bilingue: boolean;
  matiere: CodeMatiere;
  children: ReactNode;
}) {
  const [choix, choisir] = useState<Locale | null>(null);
  const langue = choix ?? initiale;
  return <Version.Provider value={{ langue, bilingue, matiere, choisir }}>{children}</Version.Provider>;
}

// Bouton Français / العربية, visible seulement si l'exercice existe dans les deux langues
export function BasculeVersion() {
  const t = useTranslations("Fiche");
  const { langue, bilingue, matiere, choisir } = useVersion();
  if (!bilingue) return null;
  return (
    <div role="group" aria-label={t("langueExercice")} className="inline-flex rounded-xl border border-border bg-card p-1">
      {(["fr", "ar"] as const).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={langue === l}
          onClick={() => choisir(l)}
          className={`min-h-11 rounded-lg px-4 text-sm font-semibold ${
            langue === l ? "bg-accent text-on-accent" : "hover:text-accent"
          }`}
        >
          {nomLangue(l, matiere)}
        </button>
      ))}
    </div>
  );
}

// Texte simple (titre) dans la langue choisie
export function TexteVersion({ texte, className }: { texte: TexteBilingue; className?: string }) {
  const v = enLangue(texte, useVersion().langue);
  return (
    <span lang={v.langue} dir={directionOf(v.langue)} className={className}>
      {v.texte}
    </span>
  );
}

// Énoncé, solution, indice... dans la langue choisie ; numero : affiché en gras devant
export function RenduVersion({ texte, numero }: { texte: TexteBilingue; numero?: number }) {
  const v = enLangue(texte, useVersion().langue);
  return <RenduMath contenu={numero ? `**${numero}.** ${v.texte}` : v.texte} langue={v.langue} />;
}

// En-tête de la feuille : chapitre et difficulté d'un côté, titre de l'autre
export function EnTeteFeuille({ titre, infos }: { titre: TexteBilingue; infos: string }) {
  const { langue } = enLangue(titre, useVersion().langue);
  return (
    <div lang={langue} dir={directionOf(langue)} className="flex justify-between gap-4 text-sm">
      <span>{infos}</span>
      <TexteVersion texte={titre} className="font-semibold" />
    </div>
  );
}
