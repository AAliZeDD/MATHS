import type { ReactNode } from "react";

/**
 * Feuille au format « examen » : proportions A4 sur grand écran,
 * pleine largeur sur téléphone, et vraie page A4 à l'impression (voir globals.css).
 * Elle reste blanche avec du texte noir dans les deux thèmes, comme une copie papier.
 */
export function FeuilleA4({ children, enTete }: { children: ReactNode; enTete?: ReactNode }) {
  return (
    <article className="feuille-a4">
      {enTete && <header className="feuille-a4-entete">{enTete}</header>}
      {children}
    </article>
  );
}
