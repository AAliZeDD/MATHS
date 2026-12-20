import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseEnv } from "./env";

// Pages accessibles sans être connecté
const PAGES_PUBLIQUES = ["/connexion", "/installation", "/api/ping"];

// Rafraîchit la session Supabase à chaque requête et protège le site :
// sans connexion, toute page redirige vers /connexion.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // Ne rien mettre entre createServerClient et getClaims (recommandation Supabase).
  const { data } = await supabase.auth.getClaims();
  const connecte = Boolean(data?.claims?.sub);

  const { pathname } = request.nextUrl;
  const pagePublique = PAGES_PUBLIQUES.some((p) => pathname === p || pathname.startsWith(p + "/"));

  if (!connecte && !pagePublique) {
    // On garde la page demandée pour y revenir après la connexion (ex. lien du QR code)
    const suite = pathname === "/" ? "" : pathname + request.nextUrl.search;
    return redirectWithCookies(request, response, "/connexion", suite ? { suite } : undefined);
  }
  if (connecte && pagePublique && pathname !== "/api/ping") {
    return redirectWithCookies(request, response, "/");
  }
  return response;
}

// Redirection qui conserve les cookies de session éventuellement rafraîchis
function redirectWithCookies(
  request: NextRequest,
  from: NextResponse,
  path: string,
  query?: Record<string, string>,
) {
  const target = request.nextUrl.clone();
  target.pathname = path;
  target.search = query ? "?" + new URLSearchParams(query).toString() : "";
  const redirect = NextResponse.redirect(target);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
