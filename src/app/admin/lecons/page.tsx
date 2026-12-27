import { ListeLecons } from "@/components/ListeLecons";

export default async function PageLeconsAdmin({ searchParams }: PageProps<"/admin/lecons">) {
  return <ListeLecons recherche={await searchParams} admin />;
}
