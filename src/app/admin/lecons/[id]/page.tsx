import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { EnTete } from "@/components/EnTete";
import type { LigneLecon } from "@/lib/lecons";
import { matiereDe } from "@/lib/matieres";
import { createClient } from "@/lib/supabase/server";
import type { Chapitre } from "@/lib/types";
import { EditeurLecon } from "../EditeurLecon";

export default async function PageModifierLecon({ params }: PageProps<"/admin/lecons/[id]">) {
  const { id } = await params;
  const t = await getTranslations("Lecons");
  const supabase = await createClient();
  const [{ data }, { data: chapitres }] = await Promise.all([
    supabase.from("lecons").select("*, chapitres(*)").eq("id", id).maybeSingle(),
    supabase.from("chapitres").select("*").order("ordre").order("nom"),
  ]);
  if (!data) notFound();
  const lecon = data as unknown as LigneLecon;
  const matiere = matiereDe(lecon.chapitres ?? lecon);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTete matiere={matiere} />
      <h1 className="text-2xl font-bold">{t("modifier")}</h1>
      <EditeurLecon
        initial={{
          id: lecon.id,
          titre: lecon.titre,
          contenu: lecon.contenu,
          matiere,
          chapitre_id: lecon.chapitre_id,
          langue: lecon.langue,
          publie: lecon.publie,
          traduction: { titre: lecon.titre_trad ?? "", contenu: lecon.contenu_trad ?? "" },
        }}
        chapitres={(chapitres ?? []) as Chapitre[]}
      />
    </div>
  );
}
