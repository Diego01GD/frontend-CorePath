"use client";

import { useEffect, useRef, useState } from "react";
import { LIMITE_MS, segundosParaCierre } from "@/lib/inactividad";
import { borrarProgresos } from "@/lib/progreso-test";

// Cierre por inactividad desde el navegador: los laboratorios usan equipos compartidos y el tiempo límite
// de sesión de Supabase es de pago. Supabase no lo hace por nosotros, así que la sesión se cierra aquí.
const CLAVE = "corepath:ultima-actividad"; // compartida: la actividad en otra pestaña también cuenta
const EVENTOS = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;

export default function CierreInactividad() {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [restante, setRestante] = useState<number | null>(null);

  useEffect(() => {
    let ultima = Date.now();
    let guardada = 0;
    const marcar = () => {
      ultima = Date.now();
      if (ultima - guardada < 5000) return; // no escribir en cada movimiento del ratón
      guardada = ultima;
      try {
        localStorage.setItem(CLAVE, String(ultima));
      } catch {}
    };
    const cerrar = async () => {
      borrarProgresos();
      // El mismo cierre que el botón del menú; si la red falla, el login igual pide entrar de nuevo
      await fetch("/auth/salir", { method: "POST" }).catch(() => {});
      location.replace("/login");
    };

    marcar();
    EVENTOS.forEach((e) => window.addEventListener(e, marcar, { passive: true }));
    const reloj = setInterval(() => {
      let otraPestana = 0;
      try {
        otraPestana = Number(localStorage.getItem(CLAVE)) || 0;
      } catch {}
      const inactivo = Date.now() - Math.max(ultima, otraPestana);
      if (inactivo >= LIMITE_MS) {
        clearInterval(reloj);
        cerrar();
      } else setRestante(segundosParaCierre(inactivo));
    }, 1000);
    return () => {
      clearInterval(reloj);
      EVENTOS.forEach((e) => window.removeEventListener(e, marcar));
    };
  }, []);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (restante !== null && !d.open) d.showModal();
    if (restante === null && d.open) d.close();
  }, [restante]);

  return (
    <dialog ref={dialogo} className="modal modal-bottom sm:modal-middle" aria-labelledby="inactividad-titulo">
      <div className="modal-box max-w-md bg-cards p-6 text-ctext sm:p-8">
        <h2 id="inactividad-titulo" className="font-titulos text-2xl font-bold">¿Sigues ahí?</h2>
        <p className="mt-3 text-ctext-2" aria-live="polite">
          Por seguridad, tu sesión se cerrará en {restante ?? 0} s porque no hay actividad. Si no terminaste el test, tu
          avance se borrará.
        </p>
        <form method="dialog" className="mt-6 flex justify-end">
          <button type="submit" className="btn btn-primary" autoFocus>
            Seguir aquí
          </button>
        </form>
      </div>
    </dialog>
  );
}
