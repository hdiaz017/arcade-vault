import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

// SPEC 10: solo refresca la sesión de Supabase (cookies) en cada petición.
// No consulta `profiles` ni redirige: eso lo hace el cliente con `useAuth()`.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, publishableKey } = getSupabaseEnv();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // Evita que una CDN cachee una respuesta con cookies de sesión.
        Object.entries(headers).forEach(([key, value]) =>
          response.headers.set(key, value),
        );
      },
    },
  });

  // Valida el JWT y renueva los tokens caducados. No quitar: sin esta
  // llamada la sesión no se refresca.
  await supabase.auth.getClaims();

  return response;
}

export const config = {
  matcher: [
    // Todo salvo estáticos de Next, imágenes optimizadas y archivos públicos.
    "/((?!_next/static|_next/image|favicon.ico|games/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|wav|ogg|json|txt|woff2?)$).*)",
  ],
};
