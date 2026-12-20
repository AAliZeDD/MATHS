import { notFound } from "next/navigation";
import { getProfilCourant } from "@/lib/auth";

// Toutes les pages /admin/* sont réservées à l'admin.
// (Les Server Actions revérifient aussi le rôle, et le RLS protège la base.)
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const profil = await getProfilCourant();
  if (profil?.role !== "admin") notFound();
  return children;
}
