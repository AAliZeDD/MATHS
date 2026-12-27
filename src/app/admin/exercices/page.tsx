import { ListeExercicesAdmin } from "@/components/ListeExercicesAdmin";

export default async function PageExercicesAdmin({ searchParams }: PageProps<"/admin/exercices">) {
  return <ListeExercicesAdmin type="exercice" recherche={await searchParams} />;
}
