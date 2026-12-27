import { ListeExercices } from "@/components/ListeExercices";

export default async function PageExercices({ searchParams }: PageProps<"/exercices">) {
  return <ListeExercices type="exercice" recherche={await searchParams} />;
}
