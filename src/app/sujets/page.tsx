import { ListeExercices } from "@/components/ListeExercices";

export default async function PageSujets({ searchParams }: PageProps<"/sujets">) {
  return <ListeExercices type="sujet" recherche={await searchParams} />;
}
