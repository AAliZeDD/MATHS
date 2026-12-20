import type { ReactNode } from "react";
import { directionOf, type Locale } from "@/i18n/config";

// Conteneur d'un contenu d'exercice (énoncé, solution...).
// Son sens d'écriture suit la langue de l'EXERCICE, pas celle de l'interface.
export function BlocExercice({ langue, children }: { langue: Locale; children: ReactNode }) {
  return (
    <div lang={langue} dir={directionOf(langue)} className="text-start leading-relaxed">
      {children}
    </div>
  );
}
