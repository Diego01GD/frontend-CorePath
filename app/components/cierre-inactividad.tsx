"use client";

import { useEffect, useRef, useState } from "react";
import { cookieActividad, leerActividad, LIMITE_MS, segundosParaCierre } from "@/lib/inactividad";
import { borrarProgresos } from "@/lib/progreso-test";

// Cierre por inactividad desde el navegador: los laboratorios usan equipos compartidos y el tiempo límite
// de sesión de Supabase es de pago. Supabase no lo hace por nosotros, así que la sesión se cierra aquí.
// Si la página ya no está abierta, la cierra el proxy al volver (lib/supabase/proxy.ts).
const EVENTOS = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;

export default function CierreInactividad() {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [restante, setRestante] = useState<number | null>(null);

  useEffect(() => {
    // Sin cookie la sesión ya venció (p. ej. una vista precargada en otra pestaña): 0 hace que el reloj la cierre
    let ultima = leerActividad(document.cookie) ?? 0;
    let guardada = 0;
    let cerrando = false;
    // La cookie se comparte entre pestañas: la actividad en otra también cuenta
    const inactivo = () => Date.now() - Math.max(ultima, leerActividad(document.cookie) ?? 0);
    const marcar = () => {
      // Al despertar el equipo, mover el ratón no debe revivir una sesión vencida: la cierra el reloj
      if (cerrando || inactivo() >= LIMITE_MS) return;
      ultima = Date.now();
      if (ultima - guardada < 5000) return; // no escribir en cada movimiento del ratón
      guardada = ultima;
      const { name, value, maxAge } = cookieActividad(ultima);
      document.cookie = `${name}=${value}; Path=/; Max-Age=${maxAge}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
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
      const ms = inactivo();
      if (ms >= LIMITE_MS) {
        cerrando = true;
        clearInterval(reloj);
        cerrar();
      } else setRestante(segundosParaCierre(ms));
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
