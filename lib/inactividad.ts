// Cierre de sesión por inactividad (equipos compartidos de laboratorio). Ver app/components/cierre-inactividad.tsx
export const LIMITE_MS = 15 * 60_000;
export const AVISO_MS = 60_000; // se avisa un minuto antes

// Hora de la última actividad. Caduca sola a los 15 min: si hay sesión pero falta esta cookie, el proxy cierra la sesión,
// aunque se haya cerrado la pestaña o el navegador (ahí ya no corre el reloj de la página)
export const COOKIE_ACTIVIDAD = "corepath_actividad";

export const cookieActividad = (ahora = Date.now()) => ({
  name: COOKIE_ACTIVIDAD,
  value: String(ahora),
  path: "/",
  maxAge: LIMITE_MS / 1000,
  sameSite: "lax" as const,
});

// Última actividad según document.cookie, o null si caducó o no es válida
export function leerActividad(cookies: string): number | null {
  const valor = Number(cookies.split("; ").find((c) => c.startsWith(`${COOKIE_ACTIVIDAD}=`))?.split("=")[1]);
  return valor > 0 ? valor : null;
}

// Segundos que faltan para cerrar, o null si aún no toca avisar
export function segundosParaCierre(inactivoMs: number): number | null {
  return inactivoMs >= LIMITE_MS - AVISO_MS ? Math.max(0, Math.ceil((LIMITE_MS - inactivoMs) / 1000)) : null;
}
