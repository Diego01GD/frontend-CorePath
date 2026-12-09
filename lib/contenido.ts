import { createClient } from "./supabase/client";
import type { Materia } from "./perfil";

// Contenido del informe que la institución edita en Supabase (tablas textos_letra y materias_especialidad, solo lectura)
export type ContenidoInforme = { textos: Record<string, string>; materias: Materia[] };

export const SIN_CONTENIDO: ContenidoInforme = { textos: {}, materias: [] };

/** Textos de las letras y materias de una especialidad (código CIB | WEB | IA). Si falla, el informe sale sin ellos. */
export async function obtenerContenido(especialidad: string | null): Promise<ContenidoInforme> {
  if (!especialidad) return SIN_CONTENIDO;
  const db = createClient();
  const [t, m] = await Promise.all([
    db.from("textos_letra").select("letra, texto").eq("especialidad", especialidad),
    db.from("materias_especialidad").select("semestre, nombre, descripcion, letras").eq("especialidad", especialidad)
      .order("semestre").order("orden"),
  ]);
  return {
    textos: Object.fromEntries((t.data ?? []).map((x) => [x.letra, x.texto])),
    materias: (m.data ?? []) as Materia[],
  };
}
