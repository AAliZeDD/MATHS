import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from "./config";

// Choix de la langue de l'interface, sans préfixe dans l'URL :
// 1. le cookie "langue" (choix enregistré)
// 2. sinon la langue du navigateur (arabe si elle commence par "ar")
// 3. sinon le français
async function resolveLocale(): Promise<Locale> {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(saved)) return saved;

  const accept = (await headers()).get("accept-language") ?? "";
  if (accept.trim().toLowerCase().startsWith("ar")) return "ar";

  return defaultLocale;
}

export default getRequestConfig(async () => {
  const locale = await resolveLocale();
  return {
    locale,
    timeZone: "Africa/Algiers", // dates affichées à l'heure algérienne
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
