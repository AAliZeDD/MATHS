import { createAdminClient } from "@/lib/supabase/admin";

// Appelée une fois par jour par le cron Vercel (vercel.json) :
// une petite requête suffit pour que Supabase ne mette pas le projet gratuit en pause.
export async function GET() {
  try {
    const { error } = await createAdminClient().from("chapitres").select("id", { head: true, count: "exact" });
    return Response.json({ ok: !error });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
