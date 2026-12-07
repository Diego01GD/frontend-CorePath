"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileSearch, Trash2 } from "lucide-react";
import { AREAS } from "./selector-especialidad";
import {
  api,
  ApiError,
  type Area,
  type Cambio,
  type Coleccion,
  type DatosCarga,
  type DocumentoCargado,
  type ResultadoPrueba,
  type VistaPrevia,
} from "@/lib/api";

// Secciones de /admin (base de conocimiento de A.N.A). Las reglas reales (tamaño, columnas, áreas) las valida el backend;
// aquí solo se guía a quien administra y se muestran sus mensajes tal cual

export const COLECCIONES: { id: Coleccion; nombre: string; ayuda: string }[] = [
  { id: "marcos_referencia", nombre: "Marcos de referencia", ayuda: "Competencias, perfiles y planes de estudio" },
  { id: "mercado_laboral", nombre: "Mercado laboral", ayuda: "Encuestas, vacantes y salarios" },
];

const nombreArea = (a: string) => AREAS.find((x) => x.area === a)?.nombre ?? (a || "Sin área");
const nombreColeccion = (c: string) => COLECCIONES.find((x) => x.id === c)?.nombre ?? c;

const FECHA = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Merida" });
const fecha = (iso: string | null | undefined) => (iso ? FECHA.format(new Date(iso)) : "—");

const mensaje = (e: unknown) => (e instanceof ApiError ? e.message : "Ocurrió un error inesperado. Intenta de nuevo.");

const CAMPO = "flex flex-col gap-1.5 text-sm font-semibold";
const TARJETA = "rounded-2xl border border-bordes-s/40 bg-cards p-5 sm:p-6";

function Aviso({ tipo, children }: { tipo: "error" | "ok" | "atencion"; children: React.ReactNode }) {
  const Icono = tipo === "ok" ? CheckCircle2 : AlertTriangle;
  const color = tipo === "ok" ? "bg-success/10 text-success" : tipo === "error" ? "bg-error/10 text-error" : "bg-primary/10 text-primary";
  return (
    <div role={tipo === "error" ? "alert" : "status"} className={`flex items-start gap-2 rounded-2xl px-4 py-3 text-sm leading-6 ${color}`}>
      <Icono size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="text-ctext">{children}</div>
    </div>
  );
}

function SelectorColeccion({ valor, onCambiar, id }: { valor: Coleccion; onCambiar: (c: Coleccion) => void; id: string }) {
  return (
    <label htmlFor={id} className={CAMPO}>
      Colección
      <select id={id} className="select w-full" value={valor} onChange={(e) => onCambiar(e.target.value as Coleccion)}>
        {COLECCIONES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nombre} ({c.ayuda.toLowerCase()})
          </option>
        ))}
      </select>
    </label>
  );
}

// ---------- Cargar documento ----------

export function CargarDocumento({ alGuardar }: { alGuardar: () => void }) {
  const [coleccion, setColeccion] = useState<Coleccion>("marcos_referencia");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [area, setArea] = useState<Area | "">("");
  const [fuente, setFuente] = useState("");
  const [documento, setDocumento] = useState("");
  const [vista, setVista] = useState<VistaPrevia | null>(null);
  const [ocupado, setOcupado] = useState<"revisando" | "guardando" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState<{ fragmentos: number; nombre: string } | null>(null);
  const [entradaArchivo, setEntradaArchivo] = useState(0); // cambiar la key vacía el <input type="file">

  const esPdf = archivo?.name.toLowerCase().endsWith(".pdf") ?? false;
  const datos: DatosCarga | null = archivo
    ? { archivo, coleccion, ...(esPdf ? { area, fuente: fuente.trim(), documento: documento.trim() } : {}) }
    : null;

  // Cualquier cambio invalida la vista previa: lo que se guarda es exactamente lo que se revisó
  const cambio = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setVista(null);
    setError(null);
    setGuardado(null);
  };

  const revisar = async (e: FormEvent) => {
    e.preventDefault();
    if (!datos) return;
    if (esPdf && (!area || !fuente.trim())) {
      setError("Para un PDF indica el área y la fuente (por ejemplo: NICE, WorldSkills, Stack Overflow).");
      return;
    }
    setOcupado("revisando");
    setError(null);
    setGuardado(null);
    try {
      setVista((await api.admin.vistaPrevia(datos)).vista_previa);
    } catch (err) {
      setError(mensaje(err));
    } finally {
      setOcupado(null);
    }
  };

  const guardar = async () => {
    if (!datos || !vista) return;
    setOcupado("guardando");
    setError(null);
    try {
      const r = await api.admin.guardar(datos);
      setGuardado({ fragmentos: r.guardado.fragmentos, nombre: vista.nombre });
      setVista(null);
      setArchivo(null);
      setDocumento("");
      setEntradaArchivo((n) => n + 1);
      alGuardar();
    } catch (err) {
      setError(mensaje(err));
    } finally {
      setOcupado(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={revisar} className={`${TARJETA} flex flex-col gap-5`}>
        <div>
          <h2 className="font-titulos text-2xl font-semibold">Cargar un documento</h2>
          <p className="mt-1 text-sm text-ctext-2">
            Sube un PDF o un CSV. Primero verás una vista previa de cómo se dividirá en fragmentos; nada se guarda hasta que lo confirmes.
          </p>
        </div>

        <SelectorColeccion id="carga-coleccion" valor={coleccion} onCambiar={cambio(setColeccion)} />

        <label htmlFor="carga-archivo" className={CAMPO}>
          Archivo (PDF o CSV, máximo 20 MB)
          <input
            key={entradaArchivo}
            id="carga-archivo"
            type="file"
            accept=".pdf,.csv,application/pdf,text/csv"
            required
            className="file-input w-full"
            onChange={(e) => cambio(setArchivo)(e.target.files?.[0] ?? null)}
          />
        </label>

        {archivo && esPdf && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label htmlFor="carga-area" className={CAMPO}>
              Área
              <select id="carga-area" className="select w-full" value={area} required onChange={(e) => cambio(setArea)(e.target.value as Area)}>
                <option value="" disabled>
                  Elige un área
                </option>
                {AREAS.map((a) => (
                  <option key={a.area} value={a.area}>
                    {a.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label htmlFor="carga-fuente" className={CAMPO}>
              Fuente
              <input
                id="carga-fuente"
                className="input w-full"
                placeholder="Ej. NICE, WorldSkills, ACM"
                value={fuente}
                required
                maxLength={120}
                onChange={(e) => cambio(setFuente)(e.target.value)}
              />
            </label>
            <label htmlFor="carga-documento" className={`${CAMPO} sm:col-span-2`}>
              <span>
                Nombre del documento <span className="font-normal text-ctext-2">(opcional; si lo dejas vacío se usa el nombre del archivo)</span>
              </span>
              <input
                id="carga-documento"
                className="input w-full"
                value={documento}
                maxLength={200}
                onChange={(e) => cambio(setDocumento)(e.target.value)}
              />
            </label>
          </div>
        )}

        {archivo && !esPdf && (
          <Aviso tipo="atencion">
            En un CSV cada fila lleva su propia área y fuente: columnas <strong>texto</strong>, <strong>area</strong> y{" "}
            <strong>fuente</strong> (obligatorias) y <strong>documento</strong>, <strong>seccion</strong> (opcionales). Las áreas
            válidas son <code>ciberseguridad</code>, <code>desarrollo</code> e <code>ia</code>.
          </Aviso>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <a
            href="/plantilla_conocimiento.csv"
            download
            className="-mx-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-primary hover:bg-primary/10"
          >
            <Download size={16} aria-hidden="true" />
            Descargar plantilla CSV
          </a>
          <button type="submit" className="btn btn-primary" disabled={!archivo || ocupado !== null}>
            {ocupado === "revisando" ? <span className="loading loading-spinner loading-sm" aria-hidden="true" /> : <FileSearch size={18} aria-hidden="true" />}
            {ocupado === "revisando" ? "Revisando…" : "Revisar archivo"}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="flex flex-col gap-4">
        {error && <Aviso tipo="error">{error}</Aviso>}
        {guardado && (
          <Aviso tipo="ok">
            Se guardaron <strong>{guardado.fragmentos}</strong> fragmentos de «{guardado.nombre}». A.N.A ya puede usarlos en sus respuestas.
          </Aviso>
        )}
      </div>

      {vista && (
        <section className={`${TARJETA} flex flex-col gap-4`} aria-labelledby="titulo-vista">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="titulo-vista" className="font-titulos text-2xl font-semibold">
              Vista previa
            </h2>
            <p className="text-sm text-ctext-2">
              {vista.nombre} · {nombreColeccion(vista.coleccion)} · <strong className="text-ctext">{vista.fragmentos}</strong> fragmentos
            </p>
          </div>

          {vista.avisos.map((a) => (
            <Aviso key={a} tipo="atencion">
              {a}
            </Aviso>
          ))}

          <p className="text-sm text-ctext-2">Así se ven los primeros fragmentos:</p>
          <ol className="flex flex-col gap-3">
            {vista.muestras.map((m, i) => (
              <li key={i} className="rounded-xl bg-primary/5 p-4 text-sm">
                <p className="mb-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-ctext-2">
                  <span>{nombreArea(m.area)}</span>
                  <span>{m.fuente}</span>
                  {m.documento && <span>{m.documento}</span>}
                  {m.seccion && <span>{m.seccion}</span>}
                </p>
                <p className="line-clamp-5 whitespace-pre-line leading-6">{m.texto}</p>
              </li>
            ))}
          </ol>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <p className="text-sm text-ctext-2">Se hará un respaldo de la base antes de guardar. Puede tardar unos minutos.</p>
            <button type="button" className="btn btn-primary" onClick={guardar} disabled={ocupado !== null}>
              {ocupado === "guardando" && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
              {ocupado === "guardando" ? "Guardando…" : "Guardar en la base"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

// ---------- Documentos ----------

export function ListaDocumentos({ alBorrar }: { alBorrar: () => void }) {
  const [documentos, setDocumentos] = useState<DocumentoCargado[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [coleccion, setColeccion] = useState<Coleccion>("marcos_referencia");
  const [confirmando, setConfirmando] = useState<DocumentoCargado | null>(null);

  useEffect(() => {
    api.admin.documentos().then(setDocumentos, (e) => setError(mensaje(e)));
  }, []);

  const visibles = useMemo(() => documentos?.filter((d) => d.coleccion === coleccion) ?? [], [documentos, coleccion]);
  const total = visibles.reduce((s, d) => s + d.fragmentos, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-full max-w-md">
          <SelectorColeccion id="lista-coleccion" valor={coleccion} onCambiar={(c) => { setColeccion(c); setConfirmando(null); }} />
        </div>
        {documentos && (
          <p className="text-sm text-ctext-2">
            {visibles.length} grupos · {total.toLocaleString("es-MX")} fragmentos
          </p>
        )}
      </div>

      {error && <Aviso tipo="error">{error}</Aviso>}
      {!error && documentos === null && (
        <span className="loading loading-spinner loading-lg text-primary" aria-label="Cargando documentos" />
      )}
      {documentos && visibles.length === 0 && <p className="text-ctext-2">Esta colección no tiene documentos.</p>}

      {visibles.length > 0 && (
        <ul className="flex flex-col gap-3">
          {visibles.map((d) => {
            const clave = `${d.fuente}|${d.documento}|${d.id_documento}|${d.area}`;
            const abierto = confirmando !== null && `${confirmando.fuente}|${confirmando.documento}|${confirmando.id_documento}|${confirmando.area}` === clave;
            return (
              <li key={clave} className={TARJETA}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{d.documento || d.fuente}</p>
                    <p className="mt-1 text-sm text-ctext-2">
                      {d.fuente} · {nombreArea(d.area)} · {d.fragmentos.toLocaleString("es-MX")} fragmentos
                    </p>
                    <p className="mt-1 text-xs text-ctext-2">
                      {d.id_documento ? `Cargado por ${d.cargado_por ?? "—"} el ${fecha(d.cargado_en)}` : "Carga original de la base"}
                    </p>
                  </div>
                  {!abierto && (
                    <button
                      type="button"
                      onClick={() => setConfirmando(d)}
                      aria-label={`Borrar ${d.documento || d.fuente}`}
                      className="-mx-3 inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold text-error hover:bg-error/10"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      Borrar
                    </button>
                  )}
                </div>
                {abierto && <ConfirmarBorrado doc={d} alCancelar={() => setConfirmando(null)} alBorrar={alBorrar} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ConfirmarBorrado({ doc, alCancelar, alBorrar }: { doc: DocumentoCargado; alCancelar: () => void; alBorrar: () => void }) {
  const [entendido, setEntendido] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const original = doc.id_documento === null;

  const borrar = async () => {
    setBorrando(true);
    setError(null);
    try {
      // Lo cargado aquí se borra por su id; lo de la carga original, por fuente y documento (todas sus áreas)
      await api.admin.borrar(
        original
          ? { coleccion: doc.coleccion, fuente: doc.fuente, documento: doc.documento || undefined }
          : { coleccion: doc.coleccion, id_documento: doc.id_documento },
      );
      alBorrar(); // la lista se vuelve a montar con los datos nuevos
    } catch (err) {
      setError(mensaje(err));
      setBorrando(false);
    }
  };

  return (
    <div className="mt-4 flex flex-col gap-3 border-t border-bordes-s/40 pt-4">
      {original ? (
        <Aviso tipo="error">
          Este documento viene de la <strong>carga original</strong> de la base. Se borrarán todos los fragmentos de «
          {doc.documento || doc.fuente}» en <strong>todas las áreas</strong>, y A.N.A dejará de usarlos.
        </Aviso>
      ) : (
        <Aviso tipo="atencion">Se borrarán sus {doc.fragmentos} fragmentos y A.N.A dejará de usarlos.</Aviso>
      )}
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" className="checkbox checkbox-sm mt-0.5" checked={entendido} onChange={(e) => setEntendido(e.target.checked)} />
        Entiendo que se hará un respaldo y que para recuperar el documento habrá que restaurarlo desde el servidor o volver a cargarlo.
      </label>
      {error && <Aviso tipo="error">{error}</Aviso>}
      <div className="flex justify-end gap-3">
        <button type="button" className="btn btn-ghost" onClick={alCancelar} disabled={borrando}>
          Cancelar
        </button>
        <button type="button" className="btn btn-error" onClick={borrar} disabled={!entendido || borrando}>
          {borrando && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
          {borrando ? "Borrando…" : "Borrar definitivamente"}
        </button>
      </div>
    </div>
  );
}

// ---------- Probar una pregunta ----------

export function ProbarPregunta() {
  const [area, setArea] = useState<Area>("ciberseguridad");
  const [pregunta, setPregunta] = useState("");
  const [resultado, setResultado] = useState<ResultadoPrueba | null>(null);
  const [probando, setProbando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const probar = async (e: FormEvent) => {
    e.preventDefault();
    setProbando(true);
    setError(null);
    try {
      setResultado(await api.admin.probar(pregunta.trim(), area));
    } catch (err) {
      setError(mensaje(err));
    } finally {
      setProbando(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={probar} className={`${TARJETA} flex flex-col gap-5`}>
        <div>
          <h2 className="font-titulos text-2xl font-semibold">Probar una pregunta</h2>
          <p className="mt-1 text-sm text-ctext-2">
            Muestra qué fragmentos de la base encontraría A.N.A para una pregunta, sin generar la respuesta. Sirve para comprobar que
            un documento recién cargado se está usando.
          </p>
        </div>
        <label htmlFor="prueba-area" className={CAMPO}>
          Área
          <select id="prueba-area" className="select w-full max-w-md" value={area} onChange={(e) => setArea(e.target.value as Area)}>
            {AREAS.map((a) => (
              <option key={a.area} value={a.area}>
                {a.nombre}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="prueba-pregunta" className={CAMPO}>
          Pregunta
          <textarea
            id="prueba-pregunta"
            className="textarea w-full"
            rows={3}
            minLength={3}
            maxLength={500}
            required
            placeholder="Ej. ¿Qué hace un pentester?"
            value={pregunta}
            onChange={(e) => setPregunta(e.target.value)}
          />
        </label>
        <div className="flex justify-end">
          <button type="submit" className="btn btn-primary" disabled={probando || pregunta.trim().length < 3}>
            {probando && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
            {probando ? "Buscando…" : "Buscar fragmentos"}
          </button>
        </div>
      </form>

      <div aria-live="polite">{error && <Aviso tipo="error">{error}</Aviso>}</div>

      {resultado && (
        <section className="flex flex-col gap-3" aria-labelledby="titulo-prueba">
          <h2 id="titulo-prueba" className="font-titulos text-2xl font-semibold">
            Fragmentos encontrados
          </h2>
          <p className="text-sm text-ctext-2">
            Búsqueda en inglés: <em>{resultado.consulta_en_ingles}</em>. Una distancia menor significa más parecido a la pregunta.
          </p>
          {resultado.fragmentos.length === 0 && <p className="text-ctext-2">No se encontraron fragmentos para esa área.</p>}
          <ol className="flex flex-col gap-3">
            {resultado.fragmentos.map((f, i) => (
              <li key={i} className={TARJETA}>
                <p className="mb-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-ctext-2">
                  <span className="text-primary">{f.tipo === "marco" ? "Marco de referencia" : "Mercado laboral"}</span>
                  <span>{f.fuente}</span>
                  <span>Distancia {f.distancia.toFixed(3)}</span>
                </p>
                <p className="whitespace-pre-line text-sm leading-6">{f.texto}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

// ---------- Historial ----------

export function Historial() {
  const [cambios, setCambios] = useState<Cambio[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.admin.cambios().then(setCambios, (e) => setError(mensaje(e)));
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-ctext-2">
        Últimas 50 cargas y borrados. El nombre del respaldo sirve para restaurar la base desde el servidor si algo sale mal.
      </p>
      {error && <Aviso tipo="error">{error}</Aviso>}
      {!error && cambios === null && <span className="loading loading-spinner loading-lg text-primary" aria-label="Cargando historial" />}
      {cambios?.length === 0 && <p className="text-ctext-2">Todavía no hay cambios registrados.</p>}
      {!!cambios?.length && (
        <ul className="flex flex-col gap-3">
          {cambios.map((c, i) => (
            <li key={i} className={TARJETA}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-semibold">
                  <span className={c.accion === "borrar" ? "text-error" : "text-success"}>{c.accion === "borrar" ? "Borrado" : "Carga"}</span>
                  {" · "}
                  {c.archivo ?? c.id_documento ?? "—"}
                </p>
                <time dateTime={c.fecha} className="text-sm text-ctext-2">
                  {fecha(c.fecha)}
                </time>
              </div>
              <p className="mt-1 text-sm text-ctext-2">
                {nombreColeccion(c.coleccion)} · {c.fragmentos.toLocaleString("es-MX")} fragmentos · {c.autor}
              </p>
              <p className="mt-1 break-all text-xs text-ctext-2">Respaldo: {c.respaldo || "—"}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
