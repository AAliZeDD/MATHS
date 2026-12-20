import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { EnTete } from "@/components/EnTete";
import { carte } from "@/components/ui";
import { getProfilCourant } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { FormulaireMotDePasse, FormulaireNouvelEleve } from "./Formulaires";

// Gestion des comptes élèves (admin uniquement)
export default async function PageComptes() {
  const profil = await getProfilCourant();
  if (profil?.role !== "admin") notFound();

  const t = await getTranslations("Comptes");
  const admin = createAdminClient();

  const [{ data: eleves }, { data: users }] = await Promise.all([
    admin.from("profils").select("id, nom, created_at").eq("role", "eleve").order("created_at"),
    admin.auth.admin.listUsers({ perPage: 100 }),
  ]);
  const emails = new Map(users?.users.map((u) => [u.id, u.email]) ?? []);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete />
      <h1 className="text-2xl font-bold">{t("titre")}</h1>

      <section className={carte}>
        <h2 className="text-lg font-semibold">{t("eleves")}</h2>
        {eleves && eleves.length > 0 ? (
          <ul className="mt-4 flex flex-col divide-y divide-border">
            {eleves.map((e) => (
              <li key={e.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
                <div>
                  <p className="font-semibold">{e.nom || "—"}</p>
                  <p className="text-sm text-muted" dir="ltr">
                    {emails.get(e.id)}
                  </p>
                </div>
                <FormulaireMotDePasse id={e.id} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted">{t("aucunEleve")}</p>
        )}
      </section>

      <section className={carte}>
        <h2 className="text-lg font-semibold">{t("nouvelEleve")}</h2>
        <div className="mt-4">
          <FormulaireNouvelEleve />
        </div>
      </section>
    </div>
  );
}
