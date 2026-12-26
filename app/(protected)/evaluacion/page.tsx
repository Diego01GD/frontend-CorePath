"use client";

import Link from "next/link";
import { useState } from "react";
import { enviarEvaluacion, PRUEBAS_ACTIVAS, type Evaluacion } from "@/lib/metricas";

// US-03 (temporal, solo durante las pruebas): al terminar el recorrido, el alumno califica cada vista y deja recomendaciones.
// Está en su propio apartado para no interrumpir el resultado (antes era una ventana que además inflaba su LCP).
const VISTAS = [
  { clave: "inicio_sesion", nombre: "Inicio de sesión" },
  { clave: "test", nombre: "Test vocacional" },
  { clave: "resultado", nombre: "Pantalla de resultado" },
  { clave: "informe", nombre: "Informe completo" },
  { clave: "chat", nombre: "Chat con A.N.A" },
] as const;
const MAX_TEXTO = 1000;

type Calificaciones = Record<(typeof VISTAS)[number]["clave"], number | null>;
const SIN_CALIFICAR: Calificaciones = { inicio_sesion: null, test: null, resultado: null, informe: null, chat: null };

export default function EvaluacionPage() {
  const [calif, setCalif] = useState<Calificaciones>(SIN_CALIFICAR);
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<"editando" | "enviando" | "error" | "gracias">("editando");

  if (!PRUEBAS_ACTIVAS) {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-6 py-12 text-center">
        <h1 className="font-titulos text-3xl font-bold">La evaluación no está abierta</h1>
        <p className="text-ctext-2">Este apartado solo está disponible durante las sesiones de prueba.</p>
        <Link href="/comenzar" className="btn btn-primary">Ir al inicio</Link>
      </main>
    );
  }

  if (estado === "gracias") {
    return (
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 px-6 py-12 text-center" role="status">
        <h1 className="font-titulos text-4xl font-bold">¡Gracias!</h1>
        <p className="text-ctext-2">Tu opinión nos ayuda a mejorar CorePath.</p>
        <Link href="/comenzar" className="btn btn-primary">Ir al inicio</Link>
      </main>
    );
  }

  const recomendaciones = texto.trim();
  const hayAlgo = Object.values(calif).some((v) => v !== null) || recomendaciones !== "";

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hayAlgo || estado === "enviando") return;
    setEstado("enviando");
    try {
      await enviarEvaluacion({ ...calif, recomendaciones: recomendaciones || null } satisfies Evaluacion);
      setEstado("gracias");
    } catch {
      setEstado("error");
    }
  };

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-8 sm:px-6 lg:py-12">
      <h1 className="font-titulos text-4xl font-bold sm:text-5xl">Evalúa CorePath</h1>
      <p className="mt-3 text-lg leading-8 text-ctext-2">
        Ya que recorriste el sistema, califica de 1 (muy mal) a 5 (muy bien) cada pantalla. Es opcional y anónimo; si no
        usaste alguna, déjala en blanco.
      </p>

      <form onSubmit={enviar} className="mt-8 rounded-2xl border border-bordes-s/40 bg-cards p-5 sm:p-7">
        <div className="flex flex-col gap-6">
          {VISTAS.map(({ clave, nombre }) => (
            <fieldset key={clave}>
              <legend className="mb-2 font-semibold">{nombre}</legend>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((v) => {
                  const activa = calif[clave] === v;
                  return (
                    <label
                      key={v}
                      className={`flex h-11 cursor-pointer items-center justify-center rounded-xl border font-semibold transition-colors has-focus-visible:ring-2 has-focus-visible:ring-primary ${
                        activa ? "border-primary bg-primary text-surfaces" : "border-bordes-s bg-cards hover:border-primary"
                      }`}
                    >
                      <input
                        type="radio"
                        name={clave}
                        value={v}
                        checked={activa}
                        onChange={() => setCalif({ ...calif, [clave]: v })}
                        className="sr-only"
                      />
                      {v}
                      <span className="sr-only">{v === 1 ? " (muy mal)" : v === 5 ? " (muy bien)" : ""}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>

        <label className="mt-7 flex flex-col gap-2">
          <span className="font-semibold">¿Qué cambiarías o mejorarías?</span>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={MAX_TEXTO}
            rows={4}
            aria-describedby="evaluacion-contador"
            className="textarea w-full border-bordes-s bg-cards text-ctext"
            placeholder="Opcional. No escribas tu nombre ni datos personales."
          />
          <span id="evaluacion-contador" className="self-end text-xs text-ctext-2">
            {texto.length}/{MAX_TEXTO}
          </span>
        </label>

        {estado === "error" && (
          <p role="alert" className="mt-2 text-sm text-error">No se pudo enviar. Revisa tu conexión e intenta de nuevo.</p>
        )}

        <div className="mt-6 flex justify-end">
          <button type="submit" className="btn btn-primary" disabled={!hayAlgo || estado === "enviando"}>
            {estado === "enviando" ? "Enviando…" : "Enviar evaluación"}
          </button>
        </div>
      </form>
    </main>
  );
}
