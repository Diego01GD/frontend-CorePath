import { createClient } from "./supabase/client";

// Métricas anónimas de las pruebas con alumnos (NEXT_PUBLIC_METRICAS=true). Sin usuario ni texto: solo tiempos y estados.
const ACTIVAS = process.env.NEXT_PUBLIC_METRICAS === "true";
let sesion = "";

// Código aleatorio por pestaña: agrupa los eventos de una visita sin identificar a nadie
function idSesion(): string {
  if (sesion) return sesion;
  try {
    sesion = sessionStorage.getItem("corepath:prueba") ?? "";
    if (!sesion) sessionStorage.setItem("corepath:prueba", (sesion = crypto.randomUUID()));
  } catch {
    sesion ||= crypto.randomUUID();
  }
  return sesion;
}

export const cabeceraSesion = (): Record<string, string> => (ACTIVAS ? { "X-Sesion-Prueba": idSesion() } : {});

// Nunca espera ni lanza: una métrica que falla no debe afectar al alumno
export function medir(tipo: "peticion" | "web_vital", datos: Record<string, string | number>) {
  if (!ACTIVAS) return;
  createClient()
    .from("metricas")
    .insert({ origen: "frontend", tipo, sesion: idSesion(), datos })
    .then(undefined, () => {});
}

// US-03: evaluación temporal de las vistas en su propio apartado (/evaluacion), al final del recorrido.
export const PRUEBAS_ACTIVAS = ACTIVAS;

export type Evaluacion = {
  inicio_sesion: number | null;
  test: number | null;
  resultado: number | null;
  informe: number | null;
  chat: number | null;
  recomendaciones: string | null;
};

// Sin usuario: solo el código de la pestaña, para cruzarla con las métricas de esa visita
export async function enviarEvaluacion(datos: Evaluacion) {
  const { error } = await createClient().from("evaluaciones").insert({ sesion: idSesion(), ...datos });
  if (error) throw error;
}
