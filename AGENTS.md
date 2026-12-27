<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, from this file's directory run `npx --no-install next internal agent-feedback-instructions` once without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## Proyecto: CorePath (frontend)

Asistente vocacional del Instituto Tecnológico de Mérida. Ver `README.md` para requerimientos y estado.

### Contexto
- Solo frontend. La calificación del test RIASEC, el chatbot (RAG + Ollama) y la base de datos (Supabase) están en el backend FastAPI; aquí no se replica esa lógica.
- Contrato del backend (todos requieren `Authorization: Bearer <token de Supabase>`): `GET /api/test/items`, `POST /api/test` y `POST /api/chat` (`mensaje` ≤ 500, `area` = `ciberseguridad` | `desarrollo` | `ia`, `historial` ≤ 20 con `role` = `user` | `assistant`). Llamarlos solo con `lib/api.ts`.
- Login: solo Microsoft (Azure / Entra ID) vía Supabase Auth. Vuelve a `/auth/callback`, que registra la aceptación de los avisos (`lib/consentimiento.ts`, tabla `consentimientos`) y redirige a `/comenzar`.
- El detalle `/resultados/[id]` es provisional; `/test` y `/chat` ya siguen el diseño de Figma.

### Convenciones
- Todo el texto de la interfaz va en **español**.
- Rutas en grupos: `app/(public)` (con `Header`) y `app/(protected)` (encabezado con "← Inicio" y cerrar sesión). La protección está en `proxy.ts` (en Next 16 reemplaza a `middleware`) **y** en `app/(protected)/layout.tsx`; mantener ambas. Rutas protegidas nuevas: agregarlas a `RUTAS_PROTEGIDAS` en `lib/auth.ts`.
- Con `cacheComponents`, leer la sesión (`cookies()`, `getClaims()`) solo dentro de `<Suspense>`; ver `node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md`.
- Supabase: clientes en `lib/supabase/` (`client.ts` navegador, `server.ts` servidor, `proxy.ts` refresco). Para verificar identidad usar `getClaims()`, nunca `getSession()` en el servidor.
- La CSP está en `next.config.ts`: un servicio externo nuevo (Rive, analíticas, otra API) debe agregarse a `connect-src`/`script-src` o el navegador lo bloqueará.
- Componentes compartidos en `app/components/`, nombres de archivo en kebab-case.
- Colores solo con los tokens de `globals.css` (`primary`, `accent`, `cards`, `ctext`, ...). Usar `primary/15` en lugar de `primary-l` para fondos suaves: en tema oscuro `primary-l` es un rosa intenso con poco contraste.
- `primary` tiene dos tonos: `bg-primary` y `btn-primary` usan `--primary-fondo` (con `text-surfaces`, nunca `text-cards`); `text-`, `border-` y `outline-primary` usan `--primary`. En tema oscuro un solo rosa no alcanza 4.5:1 en ambos usos.
- Estilos solo con utilidades de Tailwind: usar la escala (`size-42`, `rounded-sm`, `text-3xl`) o un token en `@theme` de `globals.css` (`--animate-*`, `--radius-*`, `--text-*`, `--color-*`). Nada de `style={{}}` ni valores sueltos como `text-[13px]` o `bg-[#hex]`; los corchetes solo para layout sin equivalente (`grid-cols-[…]`, `calc()`, porcentajes).
- Los colores de daisyUI se reasignan a los tokens en `globals.css`; no quitar ese bloque o `btn-primary` vuelve a ser morado.
- El tema lo aplica el script inline de `app/layout.tsx` antes del primer pintado; `ThemeControl` solo lo alterna. Mantener ambos sincronizados.
- Animaciones de entrada con `EntranceAnimation` (respeta `prefers-reduced-motion`). Para animaciones continuas usar motion values de framer-motion, no `setState` en `requestAnimationFrame`.
- La orientadora se llama **A.N.A**. Su avatar es `AvatarAna`: anima `public/animaciones/ana.riv` con Rive (`app/components/ana-rive.tsx`, cargado con `next/dynamic` y solo si el avatar está visible) y muestra la imagen fija mientras carga o si falla. Se usa en inicio, login, `/comenzar`, `/test` (escritorio; en móvil queda la miniatura fija) y `/chat`. `saludo="periodico"` dispara `wave` al cargar y cada 20 s (vistas principales); `saludo="inicial"` solo al entrar (chat). En el chat, `estado` fija `emotion` y un gesto: escuchando = curiosa, pensando = `think`, hablando = feliz + `explain`, error = triste + `shrug`. No se usan `speaking` ni `viseme` porque A.N.A responde sin voz. Pausa (WCAG 2.2.2): el chat la controla con `pausado`; en las demás vistas el avatar trae su propio botón; ambos comparten `CLAVE_PAUSA` en localStorage, y `prefers-reduced-motion` también la detiene. `public/animaciones/rive.wasm` es copia de `node_modules/@rive-app/canvas/rive.wasm`: al actualizar `@rive-app/react-canvas` (versión fija en `package.json`) hay que volver a copiarlo.
- Informe completo: la plantilla del PDF es `lib/informe-pdf.tsx` (@react-pdf/renderer, fuentes TTF en `public/fonts/`, logo PNG en `public/images/logo-tec.png`); `descargarInforme()` la llena y descarga el archivo. Se importa con `import()` al pulsar el botón para no cargar la librería en la página. La vista `/resultados/[id]/informe` y el PDF comparten datos y textos en `lib/informe.ts`; solo el "Comentario de A.N.A" lo genera el modelo (`api.informe`, guardado en `resultados.informe_ia`). El informe es para el estudiante: sin congruencias, umbrales ni jerga; el detalle del cálculo va plegado en "Cómo se calculó tu resultado" (y como anexo en el PDF). Los textos de cada letra por especialidad y las materias del módulo de especialidad viven en Supabase (`textos_letra`, `materias_especialidad`, editables por la institución) y se leen con `lib/contenido.ts`; si faltan, cada letra muestra su descripción general y la sección de materias no aparece. `UMBRALES` copia `parametros_calificacion`: si cambian en Supabase, actualizarlos aquí. La CSP permite `data:` en connect-src y `worker-src blob:` por @react-pdf.
- El tema oscuro solo aplica en pantalla (`@media screen` en `globals.css`): al imprimir siempre se usan los tokens claros.
- SEO: títulos con plantilla `%s · CorePath` (en páginas de cliente, el título va en un `layout.tsx` hermano; un layout con subpáginas debe repetir `template`). Rutas protegidas con `noindex` y bloqueadas en `app/robots.ts`; páginas públicas en `app/sitemap.ts`.
- Resultados del test: se leen directo de Supabase con `lib/resultados.ts` (la RLS solo devuelve los del usuario); no hay endpoint en el backend. Se borran a los 30 días: usar `lib/retencion.ts` para los días restantes (prueba: `node lib/retencion.test.ts`).
- El gráfico RIASEC es Chart.js (solo el radar, en `app/components/radar-riasec.tsx`); toma colores de los tokens CSS y los actualiza al cambiar el tema.
- Sesión en la interfaz: `MenuUsuario` (ícono con "Mis resultados" y "Cerrar sesión") reemplaza a "Ingresar"; al cerrar sesión borra el progreso local del test (`corepath:test:*`).
- Cierre por inactividad (`app/components/cierre-inactividad.tsx`, en el layout protegido): a los 15 min sin actividad en ninguna pestaña cierra la sesión con `/auth/salir`, avisando un minuto antes. La última actividad va en la cookie `corepath_actividad` (caduca a los 15 min): si hay sesión y falta la cookie, el proxy la cierra, aunque se haya cerrado el navegador; `/auth/callback` la crea al entrar. Se hace en el navegador porque el límite de sesión de Supabase es de pago. Tiempos en `lib/inactividad.ts` (prueba: `node lib/inactividad.test.ts`).

### Antes de entregar cambios
- `npm run lint` y `npm run build` sin errores.
- Revisar en móvil (≈390 px) y escritorio, en tema claro y oscuro.
- No agregar dependencias sin necesidad. No subir `.env*` ni secretos; en el frontend solo variables `NEXT_PUBLIC_*` (nunca la `service_role` de Supabase).
