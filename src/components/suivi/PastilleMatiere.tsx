import { IconeMatiere, styleMatiere } from "@/components/IconeMatiere";
import type { CodeMatiere } from "@/lib/matieres";

// Le symbole de la matière sur sa couleur
export function PastilleMatiere({ code }: { code: CodeMatiere }) {
  return (
    <span
      style={styleMatiere(code)}
      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--m-propre)] text-[var(--sur-matiere)]"
    >
      <IconeMatiere code={code} className="size-6" />
    </span>
  );
}
