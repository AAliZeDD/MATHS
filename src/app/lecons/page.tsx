import { ListeLecons } from "@/components/ListeLecons";

export default async function PageLecons({ searchParams }: PageProps<"/lecons">) {
  return <ListeLecons recherche={await searchParams} admin={false} />;
}
