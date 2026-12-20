import "server-only";
import { cookies } from "next/headers";
import { LOCALE_COOKIE } from "@/i18n/config";
import { THEME_COOKIE } from "@/lib/theme";
import type { Profil } from "@/lib/auth";

const UN_AN = 60 * 60 * 24 * 365;

// Recopie les préférences du profil dans les cookies (à la connexion).
export async function appliquerPreferences(profil: Pick<Profil, "langue_preferee" | "theme_prefere">) {
  const store = await cookies();
  store.set(LOCALE_COOKIE, profil.langue_preferee, { path: "/", maxAge: UN_AN, sameSite: "lax" });

  if (profil.theme_prefere === "systeme") {
    store.delete(THEME_COOKIE); // suivre le réglage de l'appareil
  } else {
    store.set(THEME_COOKIE, profil.theme_prefere === "sombre" ? "dark" : "light", {
      path: "/",
      maxAge: UN_AN,
      sameSite: "lax",
    });
  }
}
