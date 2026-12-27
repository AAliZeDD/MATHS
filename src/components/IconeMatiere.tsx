import {
  Atom,
  Dumbbell,
  Feather,
  Globe,
  Landmark,
  Leaf,
  MessageCircle,
  MoonStar,
  Palette,
  Sigma,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import type { CodeMatiere } from "@/lib/matieres";

const ICONES: Record<Exclude<CodeMatiere, "arabe" | "tamazight">, LucideIcon> = {
  sciences: Leaf,
  maths: Sigma,
  physique: Atom,
  francais: Feather,
  anglais: MessageCircle,
  histoire: Landmark,
  geographie: Globe,
  islamique: MoonStar,
  sport: Dumbbell,
  art: Palette,
};

// Couleur d'une matière (définie dans globals.css). Sur un même élément : styleMatiere donne sa couleur propre,
// couleurMatiere choisit la couleur affichée (--m) : la sienne, ou le gris tant qu'on ne la survole pas.
export const styleMatiere = (code: CodeMatiere) => ({ "--m-propre": `var(--matiere-${code})` }) as CSSProperties;
export const couleurMatiere = (grise: boolean) =>
  grise ? "[--m:var(--matiere-grise)] hover:[--m:var(--m-propre)]" : "[--m:var(--m-propre)]";

// Symbole de la matière. Arabe : la lettre dad ; tamazight : la lettre yaz ; les autres : un dessin.
export function IconeMatiere({ code, className }: { code: CodeMatiere; className?: string }) {
  if (code === "arabe")
    return (
      <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
        <text
          x="12"
          y="15"
          textAnchor="middle"
          fontSize="18"
          fontWeight="700"
          fill="currentColor"
          style={{ fontFamily: "var(--font-arabic)" }}
        >
          ض
        </text>
      </svg>
    );
  if (code === "tamazight")
    return (
      <svg
        viewBox="0 0 24 24"
        className={className}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M12 3v18M5 4c0 5 3 8 7 8s7-3 7-8M5 20c0-5 3-8 7-8s7 3 7 8" />
      </svg>
    );
  const Icone = ICONES[code];
  return <Icone className={className} aria-hidden="true" />;
}
