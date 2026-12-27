import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import "katex/contrib/mhchem"; // formules de chimie : $\ce{H2O}$
import type { Locale } from "@/i18n/config";
import { normaliserMath } from "@/lib/normaliserMath";
import { BlocExercice } from "./BlocExercice";

/**
 * Affiche un texte d'exercice (énoncé, solution, indice...) écrit en Markdown + LaTeX :
 *   - formule dans la ligne : $f(x) = x^2$
 *   - formule centrée :       $$\int_0^1 x\,dx$$
 * Le HTML brut n'est PAS interprété (protection XSS).
 * Le sens du texte suit la langue de l'exercice ; les formules restent toujours de gauche à droite.
 */
export function RenduMath({ contenu, langue }: { contenu: string; langue: Locale }) {
  return (
    <BlocExercice langue={langue}>
      <div className="rendu-math">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: "ignore", trust: false }]]}
        >
          {normaliserMath(contenu)}
        </ReactMarkdown>
      </div>
    </BlocExercice>
  );
}
