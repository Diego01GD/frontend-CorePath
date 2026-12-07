"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DatabaseZap, ShieldAlert } from "lucide-react";
import { CargarDocumento, Historial, ListaDocumentos, ProbarPregunta } from "../../components/admin-conocimiento";
import { api, ApiError } from "@/lib/api";

const PESTANAS = [
  { id: "cargar", nombre: "Cargar documento" },
  { id: "documentos", nombre: "Documentos" },
  { id: "probar", nombre: "Probar una pregunta" },
  { id: "historial", nombre: "Historial" },
] as const;

type Pestana = (typeof PESTANAS)[number]["id"];

// Solo para correos en ADMINISTRADORES del backend. El proxy ya exige sesión; esta comprobación solo decide qué mostrar:
// cada llamada a /api/admin vuelve a validar sesión y permiso en el servidor
export default function AdminPage() {
  const router = useRouter();
  const [acceso, setAcceso] = useState<"revisando" | "permitido" | "denegado" | "sin-conexion">("revisando");
  const [pestana, setPestana] = useState<Pestana>("cargar");
  const [cambiosBase, setCambiosBase] = useState(0); // al cargar o borrar se recargan Documentos e Historial
  const botones = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    api.admin.yo().then(
      (r) => setAcceso(r.administrador ? "permitido" : "denegado"),
      (e) => {
        if (e instanceof ApiError && e.status === 401) router.push("/login");
        else setAcceso(e instanceof ApiError && e.status === 403 ? "denegado" : "sin-conexion");
      },
    );
  }, [router]);

  // Flechas izquierda/derecha entre pestañas (patrón de tabs de WAI-ARIA)
  const moverConTeclado = (e: React.KeyboardEvent, i: number) => {
    const destino = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
    if (destino === null) return;
    e.preventDefault();
    const j = (destino + PESTANAS.length) % PESTANAS.length;
    setPestana(PESTANAS[j].id);
    botones.current[j]?.focus();
  };

  const alCambiarBase = () => setCambiosBase((n) => n + 1);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 sm:px-6 lg:py-14">
      <div className="flex items-center gap-3">
        <DatabaseZap size={34} className="shrink-0 text-primary" aria-hidden="true" />
        <h1 className="font-titulos text-4xl font-bold sm:text-5xl">Administración</h1>
      </div>
      <p className="mt-3 max-w-2xl text-ctext-2">
        Aquí se gestiona la base de conocimiento que consulta A.N.A: cargar documentos nuevos, borrar los que ya no sirven y
        revisar qué información usaría para responder. Antes de cada carga o borrado se guarda un respaldo automático.
      </p>

      <div className="mt-8" aria-live="polite">
        {acceso === "revisando" && (
          <span className="loading loading-spinner loading-lg text-primary" aria-label="Revisando tus permisos" />
        )}

        {acceso === "sin-conexion" && (
          <p className="text-ctext-2">
            No se pudo conectar con el servidor. Verifica que el backend esté encendido y recarga la página.
          </p>
        )}

        {acceso === "denegado" && (
          <div className="flex items-start gap-3 rounded-2xl bg-error/10 px-5 py-4">
            <ShieldAlert size={22} className="mt-0.5 shrink-0 text-error" aria-hidden="true" />
            <div>
              <p className="font-semibold">Tu cuenta no tiene permiso de administración.</p>
              <p className="mt-1 text-sm text-ctext-2">
                Si necesitas acceso, pide a quien mantiene el servidor que agregue tu correo a la lista de administradores.
              </p>
            </div>
          </div>
        )}
      </div>

      {acceso === "permitido" && (
        <>
          <div role="tablist" aria-label="Secciones de administración" className="flex flex-wrap gap-2 border-b border-bordes-s/40">
            {PESTANAS.map((p, i) => (
              <button
                key={p.id}
                ref={(el) => {
                  botones.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`pestana-${p.id}`}
                aria-selected={pestana === p.id}
                aria-controls={`panel-${p.id}`}
                tabIndex={pestana === p.id ? 0 : -1}
                onClick={() => setPestana(p.id)}
                onKeyDown={(e) => moverConTeclado(e, i)}
                className="-mb-px cursor-pointer border-b-2 border-transparent px-4 py-3 font-semibold text-ctext-2 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-primary aria-selected:border-primary aria-selected:text-primary"
              >
                {p.nombre}
              </button>
            ))}
          </div>

          {PESTANAS.map((p) => (
            <section
              key={p.id}
              role="tabpanel"
              id={`panel-${p.id}`}
              aria-labelledby={`pestana-${p.id}`}
              hidden={pestana !== p.id}
              className="pt-8"
            >
              {/* Cargar conserva lo escrito al cambiar de pestaña; las listas se montan al abrirlas para traer datos frescos */}
              {p.id === "cargar" && <CargarDocumento alGuardar={alCambiarBase} />}
              {p.id === "documentos" && pestana === "documentos" && <ListaDocumentos key={cambiosBase} alBorrar={alCambiarBase} />}
              {p.id === "probar" && <ProbarPregunta />}
              {p.id === "historial" && pestana === "historial" && <Historial key={cambiosBase} />}
            </section>
          ))}
        </>
      )}
    </main>
  );
}
