import { useLocale } from "next-intl";
import { directionOf, type Locale } from "@/i18n/config";
import { enLangue, titreBilingue, type LigneExercice } from "@/lib/bilingue";

// Titre d'un exercice dans une liste : dans la langue de l'interface s'il est traduit
export function TitreExercice({ exercice, className }: { exercice: LigneExercice; className?: string }) {
  const { langue, texte } = enLangue(titreBilingue(exercice), useLocale() as Locale);
  return (
    <span lang={langue} dir={directionOf(langue)} className={className}>
      {texte}
    </span>
  );
}
