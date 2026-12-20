"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocale } from "@/i18n/actions";
import { locales, type Locale } from "@/i18n/config";

// Bascule Français / العربية. Le choix est enregistré dans un cookie.
export function LanguageToggle() {
  const t = useTranslations("Langue");
  const current = useLocale() as Locale;
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(locale: Locale) {
    if (locale === current) return;
    startTransition(async () => {
      await setLocale(locale);
      router.refresh();
    });
  }

  return (
    <div
      role="group"
      aria-label={t("choisir")}
      className="inline-flex rounded-xl border border-border bg-card p-1"
    >
      {locales.map((locale) => {
        const active = locale === current;
        return (
          <button
            key={locale}
            type="button"
            lang={locale}
            aria-pressed={active}
            disabled={pending}
            onClick={() => choose(locale)}
            className={`min-h-9 min-w-11 rounded-lg px-3 text-sm font-semibold transition-colors ${
              active ? "bg-accent text-on-accent" : "text-text hover:text-accent"
            }`}
          >
            {t(locale)}
          </button>
        );
      })}
    </div>
  );
}
