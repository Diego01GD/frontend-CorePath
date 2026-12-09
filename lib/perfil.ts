// Los dos resultados del test (misma lógica v5 del backend, app/services/perfil.py):
// 1) la especialidad por interés decide; 2) las letras del código explican qué le sirve de sí mismo en esa especialidad.
// Sin imports de ejecución para poder probarlo con `node lib/perfil.test.ts`.

export type Materia = { semestre: number; nombre: string; descripcion: string | null; letras: string };

export type LetraPerfil = { letra: string; dimension: string; texto: string | null };

export type MateriaInforme = Materia & { afines: string[] }; // letras del alumno con las que conecta

const DIMENSION: Record<string, string> = {
  R: "Realista", I: "Investigador", A: "Artístico", S: "Social", E: "Emprendedor", C: "Convencional",
};

/** Segunda especialidad si su interés queda a menos de `margenMax` de la recomendada. */
export function opcionCercana(interes: Record<string, number>, ganadora: string, margenMax: number) {
  const resto = Object.entries(interes).filter(([k]) => k !== ganadora).sort(([, a], [, b]) => b - a);
  if (!(ganadora in interes) || resto.length === 0) return null;
  const margen = interes[ganadora] - resto[0][1];
  return margen < margenMax ? { clave: resto[0][0], valor: resto[0][1], margen } : null;
}

/** Cada letra del código con su texto para la especialidad recomendada (tabla textos_letra). Null si no hay texto. */
export function letrasEnEspecialidad(codigo: string, textos: Record<string, string>): LetraPerfil[] {
  return codigo.split("").map((letra) => ({ letra, dimension: DIMENSION[letra] ?? letra, texto: textos[letra] ?? null }));
}

/** Materias en orden de semestre, marcando con qué letras del alumno conecta cada una. */
export function materiasDelAlumno(materias: Materia[], codigo: string): MateriaInforme[] {
  return [...materias]
    .sort((a, b) => a.semestre - b.semestre)
    .map((m) => ({ ...m, afines: codigo.split("").filter((l) => m.letras.includes(l)) }));
}

/** "Investigador", "Investigador y Social", "Investigador, Emprendedor y Social". */
export function nombresLetras(letras: string[]): string {
  const n = letras.map((l) => DIMENSION[l] ?? l);
  return n.length <= 1 ? n.join("") : `${n.slice(0, -1).join(", ")} y ${n[n.length - 1]}`;
}
