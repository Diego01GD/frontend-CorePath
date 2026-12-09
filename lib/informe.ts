import type { InformeIA } from "./api";
import type { ContenidoInforme } from "./contenido";
import { letrasEnEspecialidad, materiasDelAlumno, opcionCercana } from "./perfil";
import { ESPECIALIDAD_POR_NOMBRE, ESPECIALIDADES, ESPECIALIDADES_PERFIL, UMBRALES, type Resultado } from "./resultados";

export const ORDEN_RIASEC = ["R", "I", "A", "S", "E", "C"];

const nombreBonito = (n: string) => ESPECIALIDAD_POR_NOMBRE[n]?.nombre ?? n;

/** Clave de puntajes (nombre del backend) de la especialidad recomendada. */
const claveRecomendada = (r: Resultado) =>
  r.especialidad ? ESPECIALIDADES_PERFIL.find((e) => e.nombre === ESPECIALIDADES[r.especialidad!]?.nombre)?.clave ?? null : null;

/** Opción cercana a la recomendada (interés a menos de margen_cercana), con nombre y color para mostrarla. */
export function cercanaDe(r: Resultado) {
  const clave = claveRecomendada(r);
  const c = clave ? opcionCercana(r.puntajes.interes, clave, UMBRALES.margenCercana) : null;
  return c && { ...c, nombre: nombreBonito(c.clave), color: ESPECIALIDAD_POR_NOMBRE[c.clave]?.color };
}

/** Datos del informe para el estudiante: los comparten la vista en pantalla, el resumen y el PDF. */
export function datosInforme(r: Resultado, contenido: ContenidoInforme) {
  const interes = Object.entries(r.puntajes.interes)
    .sort(([, a], [, b]) => b - a)
    .map(([clave, valor]) => ({ clave, nombre: nombreBonito(clave), valor, color: ESPECIALIDAD_POR_NOMBRE[clave]?.color }));
  const esp = r.especialidad ? ESPECIALIDADES[r.especialidad] : null;
  const cercana = cercanaDe(r);
  return {
    esp,
    interes,
    cercana,
    letras: letrasEnEspecialidad(r.codigo_riasec, contenido.textos),
    materias: materiasDelAlumno(contenido.materias, r.codigo_riasec),
    calculo: comoSeCalculo(esp?.nombre ?? null, cercana?.nombre ?? null, r.perfil_plano, r.tipo_resultado),
  };
}

/** Cómo se llegó al resultado, en palabras y sin umbrales (misma lógica v5 del backend). */
export function comoSeCalculo(nombre: string | null, cercana: string | null, plano: boolean, tipo: Resultado["tipo_resultado"]) {
  if (tipo === "Sin afinidad clara" || !nombre) // resultados guardados antes de la v4
    return "Tus respuestas no mostraron una preferencia marcada, así que el test de esa fecha no eligió una especialidad.";
  const base = `Comparamos cuánto te interesaron las actividades de cada especialidad. ${nombre} fue la que más te interesó`;
  if (cercana) return `${base}, pero ${cercana} quedó muy cerca; por eso te sugerimos conocer las dos.`;
  if (plano) return `${base}, aunque tus intereses salieron muy parejos entre sí; explórala antes de decidir.`;
  if (tipo === "Recomendada con nota") return `${base}, aunque con un interés moderado; explórala antes de decidir.`;
  return `${base}, con una ventaja clara sobre las otras dos.`;
}

/** Las tres listas del comentario de A.N.A; los comentarios antiguos traen "a_explorar" en lugar de "trabajos". */
export function listasComentario(ia: InformeIA): [string, string[]][] {
  const trabajos: [string, string[]] = ia.trabajos?.length ? ["A qué te podrías dedicar", ia.trabajos] : ["Para explorar", ia.a_explorar ?? []];
  return [["Tus fortalezas", ia.fortalezas], trabajos, ["Siguientes pasos", ia.siguientes_pasos]];
}
