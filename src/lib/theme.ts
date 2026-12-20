/**
 * Gestion du thème (clair / sombre).
 *
 * Le choix est stocké dans le cookie `theme` ("light" ou "dark").
 * Sans cookie, on suit le réglage de l'appareil (prefers-color-scheme).
 * Plus tard (étape 4), le choix sera aussi enregistré dans profils.theme_prefere.
 */

export type Theme = "light" | "dark";

export const THEME_COOKIE = "theme";

/**
 * Script exécuté dans <head> avant le premier affichage :
 * il pose la classe "dark" sur <html> pour éviter un flash du mauvais thème.
 */
export const themeInitScript = `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(light|dark)/);var t=m?m[1]:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");var r=document.documentElement;r.classList.toggle("dark",t==="dark");r.style.colorScheme=t;}catch(e){}})()`;

/** Applique un thème et l'enregistre dans le cookie (1 an). */
export function setTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; SameSite=Lax`;
}
