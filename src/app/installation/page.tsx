import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { EnTete } from "@/components/EnTete";
import { carte, Message } from "@/components/ui";
import { adminExiste } from "@/lib/supabase/admin";
import { FormulaireInstallation } from "./FormulaireInstallation";

// Création du premier compte (admin). Page fermée dès qu'un admin existe.
export default async function PageInstallation() {
  const t = await getTranslations("Installation");

  let installationFaite = false;
  let erreur: "erreur_cleManquante" | "erreur_inconnue" | null = null;
  try {
    installationFaite = await adminExiste();
  } catch (e) {
    erreur =
      e instanceof Error && e.message.includes("SUPABASE_SECRET_KEY")
        ? "erreur_cleManquante"
        : "erreur_inconnue";
  }
  if (installationFaite) redirect("/connexion");

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-8 px-4 py-6 sm:py-10">
      <EnTete />
      <section className={carte}>
        <h1 className="text-xl font-semibold">{t("titre")}</h1>
        <p className="mt-1 text-sm text-muted">{t("sousTitre")}</p>
        <div className="mt-5">
          {erreur ? <Message type="erreur">{t(erreur)}</Message> : <FormulaireInstallation />}
        </div>
      </section>
    </div>
  );
}
