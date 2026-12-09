import Image from "next/image";
import { useState } from "react";
import { ChevronDown, Download, Sparkles } from "lucide-react";
import EnlaceRegresar from "./enlace-regresar";
import RadarRiasec from "./radar-riasec";
import type { InformeIA } from "@/lib/api";
import type { ContenidoInforme } from "@/lib/contenido";
import { nombresLetras } from "@/lib/perfil";
import { COLOR_DIMENSION, DESCRIPCION_DIMENSION, DIMENSIONES, EXPLICACION, formatoFecha, nivel, type Resultado } from "@/lib/resultados";
import { datosInforme, listasComentario, ORDEN_RIASEC as ORDEN } from "@/lib/informe";
import { fechaBorrado } from "@/lib/retencion";

type Props = {
  resultado: Resultado;
  contenido: ContenidoInforme;
  correo: string;
  ia: InformeIA | null;
  errorIa: string;
  generando: boolean;
  onDescargar: () => void;
  onReintentar: () => void;
};

/** Informe completo en pantalla (el PDF descargable es lib/informe-pdf.tsx, con los mismos datos). */
export default function InformeVista({ resultado, contenido, correo, ia, errorIa, generando, onDescargar, onReintentar }: Props) {
  const esperandoIa = !ia && !errorIa;
  const p = resultado.puntajes;
  const { esp, interes, cercana, letras, materias, calculo } = datosInforme(resultado, contenido);
  const semestres = [...new Set(materias.map((m) => m.semestre))];
  const [verCalculo, setVerCalculo] = useState(false);

  return (
    <main className="mx-auto w-full min-w-0 max-w-4xl flex-1 px-5 py-6 print:max-w-none print:p-0 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <EnlaceRegresar href={`/resultados/${resultado.id_resultado}`}>Tu resultado</EnlaceRegresar>
        <div className="flex w-full flex-col items-stretch gap-1 sm:w-auto sm:items-end">
          <button type="button" onClick={onDescargar} disabled={generando || esperandoIa} className="btn btn-primary w-full sm:w-auto">
            {generando ? <span className="loading loading-spinner loading-sm" aria-hidden="true" /> : <Download size={18} aria-hidden="true" />}
            {generando ? "Generando PDF…" : "Descargar PDF"}
          </button>
          {esperandoIa && <span className="text-xs text-ctext-2">Disponible cuando A.N.A termine su comentario.</span>}
        </div>
      </div>

      {/* La "hoja": en pantalla parece papel; al imprimir ocupa la página completa */}
      <article className="informe min-w-0 rounded-3xl border border-bordes-s/30 bg-cards p-5 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none sm:p-12">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-bordes-s/30 pb-6">
          <div className="flex items-center gap-4">
            <Image src="/images/Logo_Tec.svg" width={52} height={57} alt="" />
            <div>
              <p className="font-titulos text-xl font-bold sm:text-2xl">Informe del test vocacional</p>
              <p className="text-sm text-ctext-2">CorePath, Instituto Tecnológico de Mérida</p>
            </div>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt className="text-ctext-2">Estudiante</dt>
            <dd className="min-w-0 font-semibold break-all">{correo}</dd>
            <dt className="text-ctext-2">Fecha del test</dt>
            <dd>{formatoFecha(resultado.creado_en)}</dd>
            <dt className="text-ctext-2">Disponible hasta</dt>
            <dd>{formatoFecha(fechaBorrado(resultado.creado_en))}</dd>
          </dl>
        </header>

        <section className="mt-8 break-inside-avoid" aria-labelledby="h-resultado">
          <h2 id="h-resultado" className="text-sm font-semibold text-ctext-2">Tu especialidad recomendada</h2>
          <p className="mt-1 font-titulos text-4xl leading-tight font-bold" style={esp ? { color: esp.color } : undefined}>
            {esp?.nombre ?? "Sin afinidad clara"}
          </p>
          <p className="mt-3 max-w-2xl leading-7 text-ctext-2">{EXPLICACION[resultado.tipo_resultado]}</p>
          {cercana && (
            <p className="mt-3 max-w-2xl leading-7">
              <strong>También te interesó mucho <span style={{ color: cercana.color }}>{cercana.nombre}</span>.</strong>{" "}
              Quedó muy cerca de la recomendada: conoce las dos antes de decidir.
            </p>
          )}
        </section>

        <section className="mt-10 break-inside-avoid" aria-labelledby="h-intereses">
          <h2 id="h-intereses" className="font-titulos text-2xl font-semibold">Tus tres intereses más fuertes</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-ctext-2">
            Son los tipos de actividad que más te atrajeron en el test{esp && <>, y esto es para lo que te sirve cada uno en {esp.nombre}</>}.
          </p>
          <ol className="mt-4 grid gap-3 sm:grid-cols-3 print:grid-cols-3">
            {letras.map((l) => (
              <li key={l.letra} className="rounded-2xl border border-bordes-s/40 p-4">
                <p className="flex items-baseline gap-2">
                  <span className="font-titulos text-3xl leading-none font-bold" style={{ color: `var(${COLOR_DIMENSION[l.letra]})` }} aria-hidden="true">
                    {l.letra}
                  </span>
                  <span className="font-semibold">{l.dimension}</span>
                </p>
                <p className="mt-2 text-sm leading-6">
                  {l.texto && esp ? <>En {esp.nombre} te sirve para {l.texto}.</> : DESCRIPCION_DIMENSION[l.letra]}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {materias.length > 0 && (
          <section className="mt-10" aria-labelledby="h-materias">
            <h2 id="h-materias" className="font-titulos text-2xl font-semibold">Materias que vas a llevar</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-ctext-2">
              Las del módulo de especialidad del Tecnológico. Marcamos las que van con tus intereses.
            </p>
            <div className="mt-4 flex flex-col gap-6">
              {semestres.map((sem) => (
                <div key={sem} className="break-inside-avoid">
                  <h3 className="text-sm font-semibold text-ctext-2">{sem}.º semestre</h3>
                  <ul className="mt-2 flex flex-col gap-3">
                    {materias.filter((m) => m.semestre === sem).map((m) => (
                      <li key={m.nombre} className="border-l-2 border-bordes-s/40 pl-4">
                        <p className="font-semibold">{m.nombre}</p>
                        {m.descripcion && <p className="text-sm leading-6 text-ctext-2">{m.descripcion}</p>}
                        {m.afines.length > 0 && (
                          <p className="mt-1 text-sm font-semibold text-primary">Va con tu interés {nombresLetras(m.afines)}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-10 break-inside-avoid" aria-labelledby="h-ana" aria-live="polite">
          <h2 id="h-ana" className="flex items-center gap-2 font-titulos text-2xl font-semibold">
            <Sparkles size={22} className="text-accent" aria-hidden="true" />
            Comentario de A.N.A
          </h2>
          <p className="mt-1 text-xs text-ctext-2">
            Generado con inteligencia artificial a partir de tus respuestas y de información del área. Es una orientación, no una decisión:
            coméntalo con tu tutor o tu coordinación de carrera.
          </p>

          {!ia && !errorIa && (
            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-dashed border-bordes-s/50 p-5 text-ctext-2">
              <span className="loading loading-dots loading-md text-accent" aria-hidden="true" />
              A.N.A está preparando tu comentario. La primera vez puede tardar hasta un minuto.
            </div>
          )}

          {errorIa && (
            <div className="mt-4 rounded-2xl border border-dashed border-bordes-s/50 p-5 print:hidden">
              <p className="text-ctext-2">{errorIa} El resto del informe es válido; puedes descargarlo ahora o intentar de nuevo más tarde.</p>
              <button type="button" onClick={onReintentar} className="btn btn-sm btn-outline mt-3 border-primary text-primary">
                Intentar de nuevo
              </button>
            </div>
          )}

          {ia && (
            <div className="mt-4">
              <p className="leading-7">{ia.resumen}</p>
              <div className="mt-6 grid gap-6 sm:grid-cols-3 print:grid-cols-3">
                {listasComentario(ia).map(([titulo, items]) => (
                  <div key={titulo}>
                    <h3 className="font-semibold">{titulo}</h3>
                    <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-sm leading-6">
                      {items.map((x) => <li key={x}>{x}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Para quien quiera el detalle (tutores, coordinación); cerrado por defecto y siempre visible al imprimir */}
        <section className="mt-10 border-t border-bordes-s/30 pt-6" aria-labelledby="h-calculo">
          <h2 id="h-calculo">
            <button
              type="button"
              onClick={() => setVerCalculo((v) => !v)}
              aria-expanded={verCalculo}
              aria-controls="calculo"
              className="flex w-full items-center justify-between gap-3 text-left font-titulos text-xl font-semibold"
            >
              Cómo se calculó tu resultado
              <ChevronDown size={22} className={`shrink-0 transition-transform print:hidden ${verCalculo ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
          </h2>

          <div id="calculo" className={verCalculo ? "" : "hidden print:block"}>
            <p className="mt-3 max-w-2xl leading-7">{calculo}</p>

            <h3 className="mt-6 font-semibold">Tu interés en cada especialidad</h3>
            <dl className="mt-3 flex flex-col gap-3">
              {interes.map(({ clave, nombre, valor, color }) => (
                <div key={clave}>
                  <div className="flex flex-wrap justify-between gap-x-3 text-sm">
                    <dt className="font-semibold">{nombre}</dt>
                    <dd>{valor.toFixed(1)} de 5, interés {nivel(valor)}</dd>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-pista" aria-hidden="true">
                    <div className="h-full rounded-full" style={{ width: `${((valor - 1) / 4) * 100}%`, background: color }} />
                  </div>
                </div>
              ))}
            </dl>

            <h3 className="mt-8 font-semibold">Tus seis tipos de interés</h3>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-ctext-2">
              Promedio de 1 a 5 de tus respuestas en cada tipo. Tus tres más altos: {nombresLetras(resultado.codigo_riasec.split(""))}.
            </p>
            <div className="mt-4 grid gap-8 md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:items-start print:grid-cols-[16rem_1fr]">
              {/* Se monta al abrir la sección: Chart.js falla al dibujar dentro de un contenedor oculto (tamaño 0) */}
              {verCalculo && (
                <div className="mx-auto w-full max-w-xs min-w-0">
                  <RadarRiasec dimensiones={p.dimensiones} />
                </div>
              )}
              <div className="min-w-0 overflow-x-auto"><table className="w-full text-left text-xs sm:text-sm">
                <thead className="text-ctext-2">
                  <tr className="border-b border-bordes-s/30">
                    <th className="py-2 font-semibold">Tipo de interés</th>
                    <th className="py-2 text-right font-semibold">Promedio</th>
                  </tr>
                </thead>
                <tbody>
                  {ORDEN.map((d) => (
                    <tr key={d} className="border-b border-bordes-s/20 align-top">
                      <td className="py-2.5 pr-4">
                        <span className="font-semibold" style={{ color: `var(${COLOR_DIMENSION[d]})` }}>{DIMENSIONES[d]}</span>
                        <span className="block text-ctext-2">{DESCRIPCION_DIMENSION[d]}</span>
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap">
                        <strong>{(p.dimensiones[d] ?? 0).toFixed(1)}</strong>
                        <span className="block text-ctext-2">{nivel(p.dimensiones[d] ?? 0)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        </section>

        <footer className="mt-12 border-t border-bordes-s/30 pt-4 text-xs leading-5 text-ctext-2">
          Informe generado por CorePath, asistente vocacional del Instituto Tecnológico de Mérida (TecNM). Basado en el modelo de intereses vocacionales de John L. Holland.
          Tus resultados se borran automáticamente el {formatoFecha(fechaBorrado(resultado.creado_en))}; esta descarga es tu copia.
        </footer>
      </article>
    </main>
  );
}
