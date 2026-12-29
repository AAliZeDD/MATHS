import { CalendarCheck, CalendarClock, GraduationCap, LayoutDashboard } from "lucide-react";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { EnTete } from "@/components/EnTete";
import type { Eleve } from "@/lib/suivi";

const ONGLETS = { suivi: LayoutDashboard, notes: GraduationCap, planning: CalendarCheck, examens: CalendarClock };
export type Onglet = keyof typeof ONGLETS;

// Haut des pages de suivi de l'admin : en-tête du site, onglets, titre et choix de l'élève
export async function EnTeteSuivi({ actif, eleves, eleve }: { actif: Onglet; eleves: Eleve[]; eleve?: Eleve }) {
  const t = await getTranslations("TableauSuivi");
  const lien = (onglet: Onglet, id?: string) => `/admin/${onglet}${id && eleves.length > 1 ? `?eleve=${id}` : ""}`;
  return (
    <>
      <EnTete />
      <nav aria-label={t("onglets")} className="no-print grid grid-cols-4 gap-1 rounded-2xl border border-border bg-card p-1">
        {(Object.keys(ONGLETS) as Onglet[]).map((o) => {
          const Icone = ONGLETS[o];
          return (
            <Link
              key={o}
              href={lien(o, eleve?.id)}
              aria-current={o === actif ? "page" : undefined}
              className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center text-xs font-semibold sm:flex-row sm:gap-2 sm:text-base ${
                o === actif ? "bg-accent text-on-accent" : "hover:text-accent"
              }`}
            >
              <Icone className="size-5 shrink-0" aria-hidden="true" />
              {t(`onglet_${o}`)}
            </Link>
          );
        })}
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">
          {t(`titre_${actif}`)}
          {eleve?.nom && ` · ${eleve.nom}`}
        </h1>
        {eleves.length > 1 && (
          <nav aria-label={t("choisirEleve")} className="flex flex-wrap gap-2">
            {eleves.map((e) => (
              <Link
                key={e.id}
                href={lien(actif, e.id)}
                aria-current={e.id === eleve?.id ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-xl border px-4 text-sm font-semibold ${
                  e.id === eleve?.id ? "border-accent text-accent" : "border-border hover:border-accent"
                }`}
              >
                {e.nom || "—"}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </>
  );
}
