import { getProfilCourant } from "@/lib/auth";
import { resumerMatieres } from "@/lib/matieres";
import { createClient } from "@/lib/supabase/server";
import { toutLire } from "@/lib/toutLire";
import type { Chapitre } from "@/lib/types";

type Ligne = { chapitre_id: string | null; matiere?: string | null; statut: string };

// Chapitres et avancement de chaque matière, pour la liste sur le côté. Lue seulement à son ouverture,
// pour ne pas ralentir chaque page. Le RLS limite l'élève aux exercices publiés.
export async function GET() {
  if (!(await getProfilCourant())) return Response.json(null, { status: 401 });
  const supabase = await createClient();
  try {
    const [exercices, { data: chapitres, error }] = await Promise.all([
      toutLire<Ligne>((de, a) => supabase.from("exercices_avec_statut").select("*").order("id").range(de, a)),
      supabase.from("chapitres").select("*").order("ordre").order("nom"),
    ]);
    if (error) throw error;
    return Response.json(resumerMatieres(exercices, chapitres as Chapitre[]), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return Response.json(null, { status: 500 });
  }
}
