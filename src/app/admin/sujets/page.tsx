import { ListeExercicesAdmin } from "@/components/ListeExercicesAdmin";

export default async function PageSujetsAdmin({ searchParams }: PageProps<"/admin/sujets">) {
  return <ListeExercicesAdmin type="sujet" recherche={await searchParams} />;
}
