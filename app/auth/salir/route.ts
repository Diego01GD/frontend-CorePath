import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// POST (no GET) para que un enlace o imagen de otro sitio no pueda cerrar la sesión
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  // local: cierra solo este navegador; global sacaría al alumno de sus otros dispositivos (p. ej. el cierre por inactividad del laboratorio)
  await supabase.auth.signOut({ scope: "local" });
  const url = request.nextUrl.clone();
  url.pathname = "/";
  url.search = "";
  return NextResponse.redirect(url, { status: 303 });
}
