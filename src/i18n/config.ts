// Langues de l'interface
export const locales = ["fr", "ar"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "fr";

// Cookie qui garde le choix de langue (plus tard aussi profils.langue_preferee)
export const LOCALE_COOKIE = "langue";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

// Sens d'écriture d'une langue (interface ou exercice)
export function directionOf(locale: Locale): "ltr" | "rtl" {
  return locale === "ar" ? "rtl" : "ltr";
}
