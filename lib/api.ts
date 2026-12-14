import { cabeceraSesion, medir } from "./metricas";
import { createClient } from "./supabase/client";

// Cliente del backend FastAPI (navegador). Adjunta el token de Supabase en cada petición.
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Sin consulta ni identificadores de resultados en las métricas
const rutaSinIds = (path: string) => path.split("?")[0].replace(/\/resultados\/[^/]+/, "/resultados/{id}");

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const { data } = await createClient().auth.getSession();
  const token = data.session?.access_token;
  // Las vistas capturan ApiError con status 401 y redirigen con useRouter().push("/login")
  if (!token) throw new ApiError(401, "Inicia sesión para continuar.");

  let res: Response;
  const inicio = performance.now();
  const registrar = (estado: number) =>
    medir("peticion", { ruta: `${init.method ?? "GET"} ${rutaSinIds(path)}`, estado, ms: Math.round(performance.now() - inicio) });
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        // Con FormData (carga de archivos) el navegador pone multipart/form-data con su boundary
        ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        Authorization: `Bearer ${token}`,
        // Evita la página de advertencia de ngrok (plan gratuito) en las respuestas de la API
        "ngrok-skip-browser-warning": "1",
        ...cabeceraSesion(),
        ...init.headers,
      },
    });
  } catch {
    registrar(0);
    // fetch solo lanza si no hubo respuesta: backend o túnel apagados, sin internet o bloqueo por CORS/CSP
    throw new ApiError(0, "No se pudo conectar con el servidor. Verifica que el backend esté encendido e intenta de nuevo.");
  }

  if (!res.ok) {
    registrar(res.status);
    const body = await res.json().catch(() => null);
    // FastAPI manda `detail` como texto (errores propios) o lista (validación 422)
    const detail = typeof body?.detail === "string" ? body.detail : "No se pudo completar la solicitud.";
    throw new ApiError(res.status, detail);
  }
  const cuerpo = (await res.json()) as T;
  // /api/chat responde 200 con estado_avatar "error" si el modelo falló: para el alumno es un error
  registrar((cuerpo as { estado_avatar?: string }).estado_avatar === "error" ? 503 : res.status);
  return cuerpo;
}

export type Area = "ciberseguridad" | "desarrollo" | "ia";
export type Mensaje = { role: "user" | "assistant"; content: string };

export type TestItems = { id_version: string; items: { codigo: string; texto: string }[] };

export type ResultadoTest = {
  id_resultado: string;
  id_version: string;
  codigo: string;
  dimensiones: Record<string, number>;
  interes: Record<string, number>;
  congruencia: Record<string, number>;
  mejor_por_congruencia: string;
  nivel_congruencia: "Alta" | "Media" | "Baja";
  mejor_por_interes: string;
  perfil_plano: boolean;
  tipo_resultado: "Recomendada" | "Recomendada con nota" | "Sin afinidad clara";
  especialidad: string | null;
  area: Area | null;
  margen: number;
  opcion_cercana: string | null; // segunda especialidad si queda a menos de 0.5
  area_opcion_cercana: Area | null;
  perfil: { letra: string; dimension: string; especialidades: string[] }[]; // explica, no decide
  empate: string;
  atencion_ok: boolean | null;
};

export type RespuestaChat = {
  datos: string;
  recomendacion: string;
  area: Area;
  estado_avatar: "talking" | "error";
  timestamp: string;
};

export type InformeIA = {
  resumen: string;
  fortalezas: string[];
  trabajos?: string[]; // puestos del área y qué hace cada uno
  a_explorar?: string[]; // solo en comentarios generados antes de dic 2026
  siguientes_pasos: string[];
  generado_en: string;
};

// --- Administración de la base de conocimiento (/admin, solo correos en ADMINISTRADORES del backend) ---
export type Coleccion = "marcos_referencia" | "mercado_laboral";

export type Fragmento = { texto: string; area: string; fuente: string; documento: string; seccion?: string };

export type VistaPrevia = {
  id_documento: string;
  coleccion: Coleccion;
  nombre: string;
  fragmentos: number;
  avisos: string[];
  muestras: Fragmento[];
};

export type DocumentoCargado = {
  coleccion: Coleccion;
  fuente: string;
  documento: string;
  id_documento: string | null; // null = vino en la carga original de la base
  area: string;
  fragmentos: number;
  cargado_por: string | null;
  cargado_en: string | null;
};

export type Cambio = {
  fecha: string;
  accion: "cargar" | "borrar";
  autor: string;
  coleccion: Coleccion;
  archivo?: string;
  filtro?: Record<string, unknown>;
  id_documento?: string;
  fragmentos: number;
  respaldo: string;
};

export type ResultadoPrueba = {
  consulta_en_ingles: string;
  fragmentos: { tipo: "marco" | "mercado"; fuente: string; texto: string; distancia: number }[];
};

export type DatosCarga = { archivo: File; coleccion: Coleccion; area?: string; fuente?: string; documento?: string };

const formularioCarga = (d: DatosCarga, guardar: boolean) => {
  const f = new FormData();
  f.append("archivo", d.archivo);
  f.append("coleccion", d.coleccion);
  f.append("area", d.area ?? "");
  f.append("fuente", d.fuente ?? "");
  f.append("documento", d.documento ?? "");
  f.append("guardar", String(guardar));
  return f;
};

// Los ítems no son personales ni cambian durante la visita: se piden una vez por pestaña.
// /comenzar los precarga para que /test pinte la primera pregunta sin esperar al backend (LCP).
let itemsCache: Promise<TestItems> | null = null;

export const api = {
  itemsTest: (version?: string) => {
    if (version) return apiFetch<TestItems>(`/api/test/items?version=${encodeURIComponent(version)}`);
    itemsCache ??= apiFetch<TestItems>("/api/test/items").catch((e) => {
      itemsCache = null; // un fallo no se guarda: "Reintentar" vuelve a pedirlos
      throw e;
    });
    return itemsCache;
  },

  enviarTest: (id_version: string, respuestas: Record<string, number>) =>
    apiFetch<ResultadoTest>("/api/test", { method: "POST", body: JSON.stringify({ id_version, respuestas }) }),

  // La primera vez el modelo tarda ~30 s; después se reutiliza el comentario guardado
  informe: (idResultado: string) =>
    apiFetch<InformeIA>(`/api/test/resultados/${encodeURIComponent(idResultado)}/informe`, { method: "POST" }),

  // El backend acepta máximo 20 mensajes de historial y 500 caracteres por pregunta
  chat: (mensaje: string, area: Area, historial: Mensaje[] = []) =>
    apiFetch<RespuestaChat>("/api/chat", {
      method: "POST",
      body: JSON.stringify({ mensaje, area, historial: historial.slice(-20) }),
    }),

  admin: {
    // ¿La cuenta con sesión es administradora? Solo decide si se muestra la opción; el backend vuelve a revisar en cada llamada
    yo: () => apiFetch<{ correo: string; administrador: boolean }>("/api/admin/yo"),
    documentos: () => apiFetch<DocumentoCargado[]>("/api/admin/documentos"),
    // Lee y fragmenta el archivo sin guardar nada
    vistaPrevia: (d: DatosCarga) =>
      apiFetch<{ vista_previa: VistaPrevia }>("/api/admin/documentos", { method: "POST", body: formularioCarga(d, false) }),
    // Respalda la base y después guarda los fragmentos (con embeddings tarda de segundos a unos minutos)
    guardar: (d: DatosCarga) =>
      apiFetch<{ guardado: { id_documento: string; fragmentos: number; respaldo: string }; vista_previa: VistaPrevia }>(
        "/api/admin/documentos",
        { method: "POST", body: formularioCarga(d, true) },
      ),
    borrar: (b: { coleccion: Coleccion; id_documento?: string | null; fuente?: string; documento?: string }) =>
      apiFetch<{ fragmentos: number; respaldo: string }>("/api/admin/documentos/borrar", { method: "POST", body: JSON.stringify(b) }),
    cambios: () => apiFetch<Cambio[]>("/api/admin/cambios"),
    probar: (pregunta: string, area: Area) =>
      apiFetch<ResultadoPrueba>("/api/admin/probar", { method: "POST", body: JSON.stringify({ pregunta, area }) }),
  },
};
