import { getTranslations } from "next-intl/server";

export type Statut = "nouveau" | "en_cours" | "reussi" | "a_refaire";

// Couleurs via les variables du thème uniquement
const styles: Record<Statut, string> = {
  nouveau: "border-border text-muted",
  en_cours: "border-accent text-accent",
  a_refaire: "border-danger text-danger",
  reussi: "border-accent bg-accent text-on-accent",
};

export async function BadgeStatut({ statut }: { statut: Statut }) {
  const t = await getTranslations("Statut");
  return (
    <span className={`inline-flex shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${styles[statut]}`}>
      {t(statut)}
    </span>
  );
}
