"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import { enregistrerTheme } from "@/app/actions/preferences";
import { setTheme, type Theme } from "@/lib/theme";

// Lit le thème réellement appliqué sur <html> et se met à jour quand il change.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

function getSnapshot(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

// Côté serveur, le thème est inconnu : on n'affiche pas encore l'icône.
function getServerSnapshot(): Theme | null {
  return null;
}

export function ThemeToggle() {
  const t = useTranslations("Theme");
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "dark" ? t("passerSombre") : t("passerClair");

  return (
    <button
      type="button"
      onClick={() => {
        setTheme(next);
        void enregistrerTheme(next); // garde le choix dans le profil
      }}
      aria-label={label}
      title={label}
      className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-card text-text transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {theme === "dark" && <SunIcon />}
      {theme === "light" && <MoonIcon />}
    </button>
  );
}

function SunIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}
