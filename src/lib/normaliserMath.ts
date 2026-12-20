/**
 * Prépare un texte collé depuis le web avant le rendu Markdown + KaTeX :
 *   - \[ ... \]  ->  formule centrée ($$ sur leurs propres lignes)
 *   - \( ... \)  ->  formule dans la ligne ($ ... $)
 *   - $$ ... $$ écrit sur une seule ligne  ->  formule centrée
 * (remark-math n'affiche en formule centrée que les $$ placés sur leurs propres lignes.)
 */
export function normaliserMath(texte: string): string {
  return texte
    .replace(/\r\n?/g, "\n")
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, f: string) => `\n$$\n${f.trim()}\n$$\n`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, f: string) => `$${f.trim()}$`)
    .replace(/^[ \t]*\$\$([^\n]+?)\$\$[ \t]*$/gm, (_, f: string) => `$$\n${f.trim()}\n$$`);
}
