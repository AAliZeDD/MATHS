import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { boutonSecondaire, carte } from "@/components/ui";

export async function SansEleve() {
  const t = await getTranslations("TableauSuivi");
  return (
    <div className={`${carte} flex flex-col items-start gap-3`}>
      <p className="text-muted">{t("aucunEleve")}</p>
      <Link href="/admin/comptes" className={boutonSecondaire}>
        {t("creerEleve")}
      </Link>
    </div>
  );
}
