import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EnTete } from "@/components/EnTete";
import { PhotosBrouillon } from "@/components/PhotosBrouillon";
import { boutonSecondaire, carte } from "@/components/ui";
import { directionOf, type Locale } from "@/i18n/config";
import { getProfilCourant } from "@/lib/auth";
import { photosDesTentatives } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";

// Page ouverte sur le téléphone via le QR code : ajouter des photos à une tentative en cours
export default async function PagePhoto({ params }: PageProps<"/photo/[tentativeId]">) {
  const { tentativeId } = await params;
  const t = await getTranslations("Photos");
  const profil = await getProfilCourant();
  if (!profil) notFound();
  const supabase = await createClient();

  // Le RLS ne renvoie que les tentatives de l'élève connecté
  const { data: x } = await supabase
    .from("tentatives")
    .select("id, eleve_id, exercice_id, numero, envoyee_at, exercices(titre, langue)")
    .eq("id", tentativeId)
    .eq("eleve_id", profil.id)
    .maybeSingle();
  if (!x) notFound();

  const ex = x.exercices as unknown as { titre: string; langue: Locale };
  const photos = (await photosDesTentatives([x.id])).get(x.id) ?? [];

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-6">
      <EnTete />
      <section className={`${carte} flex flex-col gap-4`}>
        <h1 className="text-xl font-semibold">{t("titrePage")}</h1>
        <p className="text-muted">
          <span lang={ex.langue} dir={directionOf(ex.langue)}>
            {ex.titre}
          </span>{" "}
          · {t("tentative", { n: x.numero })}
        </p>
        {x.envoyee_at ? (
          <p className="text-danger">{t("dejaEnvoye")}</p>
        ) : (
          <>
            <PhotosBrouillon eleveId={x.eleve_id} tentativeId={x.id} photos={photos} modifiable />
            <p className="text-sm text-muted">{t("aideTelephone")}</p>
          </>
        )}
        <Link href={`/exercices/${x.exercice_id}`} className={`${boutonSecondaire} self-start`}>
          {t("ouvrirExercice")}
        </Link>
      </section>
    </div>
  );
}
