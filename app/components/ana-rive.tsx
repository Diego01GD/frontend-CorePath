"use client";

import { useEffect } from "react";
import { useReducedMotion } from "framer-motion";
import { Alignment, Fit, Layout, Rive, RuntimeLoader, useRive } from "@rive-app/react-canvas";
import type { EstadoANA } from "./avatar-ana";

// El WebAssembly se sirve desde el sitio (la CSP solo permite 'self'). Es copia de node_modules/@rive-app/canvas/rive.wasm:
// al actualizar @rive-app/react-canvas hay que volver a copiarlo, o el runtime y el .wasm no coincidirán.
RuntimeLoader.setWasmUrl("/animaciones/rive.wasm");
// shortcut: el .riv del proveedor solo trae state machine inputs (sin data binding), que Rive marcará como obsoletos en su
// próxima versión mayor; por eso @rive-app/react-canvas está fijo. Al recibir un .riv con data binding, migrar y quitar esta línea.
Rive.suppressDeprecationWarnings = ["state-machine-inputs"];

// Máquina de estados "Ana" (ver README_RIVE.md del proveedor). No se usa `speaking` ni `viseme`:
// A.N.A responde con texto, sin voz, y mover la boca sin audio se vería extraño.
const EMOCION: Record<EstadoANA, number> = { reposo: 0, escuchando: 3, pensando: 5, hablando: 1, error: 2 }; // neutral, curiosa, pensando, feliz, triste
const GESTO: Partial<Record<EstadoANA, string>> = { pensando: "think", hablando: "explain", error: "shrug" };
const ESPERA_SALUDO_MS = 1500; // deja ver a Ana quieta un momento antes de saludar
const CADA_SALUDO_MS = 20_000;

export type Saludo = "inicial" | "periodico";

const entrada = (rive: Rive, nombre: string) => rive.stateMachineInputs("Ana")?.find((i) => i.name === nombre);

export default function AnaRive({ estado, pausado, saludo, onLista }: { estado: EstadoANA; pausado: boolean; saludo?: Saludo; onLista: () => void }) {
  const reducido = useReducedMotion();
  const quieta = pausado || !!reducido;
  const { rive, RiveComponent } = useRive({
    src: "/animaciones/ana.riv",
    stateMachine: "Ana",
    autoplay: false, // el efecto de abajo decide si se reproduce; en pausa se queda en el primer cuadro
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
    onLoad: onLista,
  });

  // WCAG 2.2.2: el botón de pausa y prefers-reduced-motion detienen toda la animación
  useEffect(() => {
    if (!rive) return;
    if (quieta) rive.pause();
    else rive.play();
  }, [rive, quieta]);

  useEffect(() => {
    if (!rive) return;
    const emocion = entrada(rive, "emotion");
    if (emocion) emocion.value = EMOCION[estado];
    const gesto = GESTO[estado];
    if (gesto) entrada(rive, gesto)?.fire();
  }, [rive, estado]);

  // Saludo al llegar y, en las vistas principales, cada cierto tiempo; nunca en pausa
  useEffect(() => {
    if (!rive || quieta || !saludo) return;
    const saludar = () => entrada(rive, "wave")?.fire();
    const primero = setTimeout(saludar, ESPERA_SALUDO_MS);
    const repetir = saludo === "periodico" ? setInterval(saludar, CADA_SALUDO_MS) : undefined;
    return () => {
      clearTimeout(primero);
      clearInterval(repetir);
    };
  }, [rive, quieta, saludo]);

  return <RiveComponent className="absolute inset-0" aria-hidden="true" />;
}
