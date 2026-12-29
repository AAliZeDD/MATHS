import type { InputHTMLAttributes, ReactNode } from "react";

// Classes communes (couleurs uniquement via les variables du thème)
export const boutonPrincipal =
  "inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-60";
export const boutonSecondaire =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-5 font-semibold transition-colors hover:border-accent disabled:opacity-60";
export const carte = "rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6";

// Champ de formulaire avec son libellé
export function Champ({
  label,
  ...props
}: { label: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <input
        {...props}
        className="min-h-11 rounded-xl border border-border bg-bg px-3 text-text outline-none focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/40"
      />
    </label>
  );
}

// Message d'erreur ou de succès d'un formulaire
export function Message({ type, children }: { type: "erreur" | "succes"; children: ReactNode }) {
  return (
    <p
      role={type === "erreur" ? "alert" : "status"}
      className={`rounded-xl border px-3 py-2 text-sm ${
        type === "erreur" ? "border-danger/50 text-danger" : "border-accent/50 text-accent"
      }`}
    >
      {children}
    </p>
  );
}

// Liste déroulante, date ou nombre dans un formulaire
export const champSuivi =
  "min-h-11 w-full min-w-0 rounded-xl border border-border bg-bg px-3 text-text outline-none focus:border-accent focus-visible:ring-2 focus-visible:ring-accent/40";
