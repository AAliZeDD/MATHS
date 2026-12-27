import { BookOpen, FileText, PencilLine } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import type { CodeMatiere } from "@/lib/matieres";
import { RUBRIQUES, type Rubrique } from "@/lib/rubriques";

const ICONES = { lecons: BookOpen, exercices: PencilLine, sujets: FileText };

// Leçons / Exercices / Sujets d'examen : on garde la matière (et le chapitre) en changeant de rubrique
export async function Rubriques({
  active,
  matiere,
  chapitre,
  admin = false,
}: {
  active: Rubrique;
  matiere: CodeMatiere | null;
  chapitre?: string;
  admin?: boolean;
}) {
  const t = await getTranslations("Rubriques");
  const params = new URLSearchParams();
  if (matiere) params.set("matiere", matiere);
  if (chapitre) params.set("chapitre", chapitre);
  const qs = params.size > 0 ? `?${params}` : "";
  return (
    <nav aria-label={t("choisir")} className="no-print grid grid-cols-3 gap-1 rounded-2xl border border-border bg-card p-1">
      {RUBRIQUES.map((r) => {
        const Icone = ICONES[r];
        return (
          <Link
            key={r}
            href={`${admin ? "/admin" : ""}/${r}${qs}`}
            aria-current={r === active ? "page" : undefined}
            className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-sm font-semibold sm:flex-row sm:gap-2 sm:text-base ${
              r === active ? "bg-accent text-on-accent" : "hover:text-accent"
            }`}
          >
            <Icone className="size-5 shrink-0" aria-hidden="true" />
            {t(r)}
          </Link>
        );
      })}
    </nav>
  );
}
