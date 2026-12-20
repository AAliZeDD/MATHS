import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { EnTete } from "@/components/EnTete";
import { carte } from "@/components/ui";
import { adminExiste } from "@/lib/supabase/admin";
import { FormulaireConnexion } from "./FormulaireConnexion";

export default async function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  const sp = await searchParams;
  const suite = typeof sp.suite === "string" ? sp.suite : "";
  // Tant qu'aucun admin n'existe, on passe par l'installation
  let installationFaite = true;
  try {
    installationFaite = await adminExiste();
  } catch {
    // Clé secrète absente : on affiche quand même la connexion
  }
  if (!installationFaite) redirect("/installation");

  const t = await getTranslations("Connexion");

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-8 px-4 py-6 sm:py-10">
      <EnTete />
      <section className={carte}>
        <h1 className="text-xl font-semibold">{t("titre")}</h1>
        <p className="mt-1 text-sm text-muted">{t("sousTitre")}</p>
        <div className="mt-5">
          <FormulaireConnexion suite={suite} />
        </div>
      </section>
    </div>
  );
}
