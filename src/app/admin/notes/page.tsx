import { EnTeteSuivi } from "@/components/suivi/EnTeteSuivi";
import { PageNotes } from "@/components/suivi/PageNotes";
import { SansEleve } from "@/components/suivi/SansEleve";
import { createClient } from "@/lib/supabase/server";
import { choisirEleve } from "@/lib/suivi";

export default async function PageNotesAdmin({ searchParams }: PageProps<"/admin/notes">) {
  const { eleve: choix, t } = await searchParams;
  const { eleves, eleve } = await choisirEleve(await createClient(), choix);
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <EnTeteSuivi actif="notes" eleves={eleves} eleve={eleve} />
      {eleve ? (
        <PageNotes eleveId={eleve.id} choix={t} admin base={eleves.length > 1 ? `/admin/notes?eleve=${eleve.id}` : "/admin/notes"} />
      ) : (
        <SansEleve />
      )}
    </div>
  );
}
