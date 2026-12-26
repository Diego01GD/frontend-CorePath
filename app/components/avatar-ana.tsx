"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { Saludo } from "./ana-rive";

export type EstadoANA = "reposo" | "escuchando" | "pensando" | "hablando" | "error";

export const TEXTO_ESTADO: Record<EstadoANA, string> = {
  reposo: "Lista para ayudarte",
  escuchando: "Escuchando…",
  pensando: "Pensando…",
  hablando: "Respondiendo…",
  error: "No pude responder",
};

// Movimiento CSS de la imagen de respaldo (mientras carga Rive o si falla)
const MOVIMIENTO: Record<EstadoANA, string> = {
  reposo: "",
  escuchando: "motion-safe:animate-ana-escucha",
  pensando: "motion-safe:animate-ana-piensa",
  hablando: "motion-safe:animate-ana-asiente",
  error: "",
};

// Preferencia de pausa compartida por todas las vistas (el chat la usa con su propio botón)
export const CLAVE_PAUSA = "corepath:chat:animacion-pausada";

// Rive (~2.6 MB entre el .riv y el .wasm) se carga aparte para no frenar la página
const AnaRive = dynamic(() => import("./ana-rive"), { ssr: false });

type Props = {
  estado?: EstadoANA;
  // Con `pausado` la pausa la controla la vista (chat); sin él, el avatar muestra su propio botón
  pausado?: boolean;
  saludo?: Saludo;
  alt?: string;
  className?: string;
};

// La imagen fija se muestra mientras carga Rive y se queda si falla (red, wasm bloqueado); también es el elemento del LCP.
// WCAG 2.2.2: el movimiento dura más de 5 s, así que siempre hay forma de pausarlo.
export default function AvatarAna({ estado = "reposo", pausado, saludo, alt = "", className = "" }: Props) {
  const caja = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [paginaLista, setPaginaLista] = useState(false);
  const [riveLista, setRiveLista] = useState(false);
  const [pausaPropia, setPausaPropia] = useState(false);
  const controlada = pausado !== undefined;
  const enPausa = controlada ? pausado : pausaPropia;

  // Rive solo se carga si el avatar ocupa espacio: donde está oculto (p. ej. en móvil) no se descarga
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const observador = new ResizeObserver(([e]) => setVisible(e.contentRect.width > 0));
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  // Rive espera a que termine de cargar la página: en redes lentas competía con la imagen y retrasaba el LCP
  useEffect(() => {
    const lista = () => setPaginaLista(true);
    if (document.readyState === "complete") queueMicrotask(lista);
    else window.addEventListener("load", lista, { once: true });
    return () => window.removeEventListener("load", lista);
  }, []);

  useEffect(() => {
    if (controlada) return;
    try {
      // Después del montaje, como en el chat: en el servidor no hay localStorage y el HTML inicial debe coincidir
      if (localStorage.getItem(CLAVE_PAUSA)) queueMicrotask(() => setPausaPropia(true));
    } catch {}
  }, [controlada]);

  const alternarPausa = () => {
    setPausaPropia(!pausaPropia);
    try {
      if (pausaPropia) localStorage.removeItem(CLAVE_PAUSA);
      else localStorage.setItem(CLAVE_PAUSA, "1");
    } catch {}
  };

  return (
    <div ref={caja} className={`relative ${className}`}>
      <Image
        src="/images/Lobo_Tec_SF.png"
        alt={alt}
        fill
        sizes="(min-width: 1024px) 384px, 240px"
        loading="eager"
        fetchPriority="high"
        className={`origin-bottom object-contain transition-opacity duration-300 ${riveLista ? "opacity-0" : enPausa ? "" : MOVIMIENTO[estado]}`}
      />
      {visible && paginaLista && (
        <div className={`transition-opacity duration-300 ${riveLista ? "" : "opacity-0"}`}>
          <AnaRive estado={estado} pausado={enPausa} saludo={saludo} onLista={() => setRiveLista(true)} />
        </div>
      )}
      {!controlada && riveLista && (
        <button
          type="button"
          onClick={alternarPausa}
          aria-pressed={pausaPropia}
          aria-label={pausaPropia ? "Reanudar la animación de A.N.A" : "Pausar la animación de A.N.A"}
          title={pausaPropia ? "Reanudar animación" : "Pausar animación"}
          className="absolute right-0 bottom-0 grid size-9 cursor-pointer place-items-center rounded-full bg-cards/80 text-ctext-2 shadow-sm hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:hidden"
        >
          {pausaPropia ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
