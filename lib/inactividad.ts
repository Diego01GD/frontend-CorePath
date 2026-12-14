// Cierre de sesión por inactividad (equipos compartidos de laboratorio). Ver app/components/cierre-inactividad.tsx
export const LIMITE_MS = 15 * 60_000;
export const AVISO_MS = 60_000; // se avisa un minuto antes

// Segundos que faltan para cerrar, o null si aún no toca avisar
export function segundosParaCierre(inactivoMs: number): number | null {
  return inactivoMs >= LIMITE_MS - AVISO_MS ? Math.max(0, Math.ceil((LIMITE_MS - inactivoMs) / 1000)) : null;
}
