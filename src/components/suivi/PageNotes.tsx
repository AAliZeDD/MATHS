import { getFormatter, getTranslations } from "next-intl/server";
import Link from "next/link";
import { TableauNotes } from "@/components/suivi/TableauNotes";
import { Message } from "@/components/ui";
import { aujourdHui, TRIMESTRES, trimestreDe } from "@/lib/calendrier";
import { bilanNotes } from "@/lib/notes";
import { createClient } from "@/lib/supabase/server";
import { lireNotes } from "@/lib/suivi";

// Notes d'un élève, trimestre par trimestre. admin : les cases se remplissent.
export async function PageNotes({ eleveId, choix, admin, base }: { eleveId: string; choix: unknown; admin: boolean; base: string }) {
  const t = await getTranslations("Notes");
  const format = await getFormatter();
  const toutes = await lireNotes(await createClient(), eleveId);
  if (!toutes) return <Message type="erreur">{t(admin ? "migration" : "pasEncore")}</Message>;
  const trimestre = TRIMESTRES.find((n) => String(n) === choix) ?? trimestreDe(aujourdHui());
  const notes = toutes.filter((n) => n.trimestre === trimestre);
  return (
    <>
      <nav aria-label={t("trimestres")} className="grid grid-cols-3 gap-2">
        {TRIMESTRES.map((n) => {
          const { generale } = bilanNotes(toutes.filter((x) => x.trimestre === n));
          return (
            <Link
              key={n}
              href={`${base}${base.includes("?") ? "&" : "?"}t=${n}`}
              aria-current={n === trimestre ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center rounded-xl border px-2 py-2 text-center text-sm font-semibold ${
                n === trimestre ? "border-accent text-accent" : "border-border hover:border-accent"
              }`}
            >
              {t("trimestre", { n })}
              <span className="font-normal text-muted">
                {generale ? `${format.number(generale.valeur, { maximumFractionDigits: 2 })} / 20` : "—"}
              </span>
            </Link>
          );
        })}
      </nav>
      <TableauNotes key={`${eleveId}-${trimestre}`} notes={notes} trimestre={trimestre} eleveId={admin ? eleveId : undefined} />
    </>
  );
}
