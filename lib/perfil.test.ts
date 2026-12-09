// Ejecutar: node lib/perfil.test.ts
import assert from "node:assert/strict";
import { letrasEnEspecialidad, materiasDelAlumno, nombresLetras, opcionCercana } from "./perfil.ts";

// Opción cercana: solo si la segunda queda a menos del margen
const interes = { Ciberseguridad: 3.9, "Desarrollo Web/Móvil": 4.1, "Inteligencia Artificial": 2.5 };
assert.deepEqual(opcionCercana(interes, "Desarrollo Web/Móvil", 0.5)?.clave, "Ciberseguridad");
assert.ok(Math.abs(opcionCercana(interes, "Desarrollo Web/Móvil", 0.5)!.margen - 0.2) < 1e-9);
assert.equal(opcionCercana(interes, "Desarrollo Web/Móvil", 0.1), null);
assert.equal(opcionCercana(interes, "No existe", 0.5), null);
// Empate exacto: la otra empatada es la opción cercana
assert.equal(opcionCercana({ a: 3, b: 3, c: 2 }, "a", 0.5)?.clave, "b");

// Letras: texto de la especialidad recomendada; sin texto en la tabla queda null (la vista usa la descripción general)
const l = letrasEnEspecialidad("IES", { I: "analizar datos", S: "pensar en las personas" });
assert.deepEqual(l.map((x) => x.dimension), ["Investigador", "Emprendedor", "Social"]);
assert.equal(l[0].texto, "analizar datos");
assert.equal(l[1].texto, null);

// Materias: orden por semestre y letras del alumno con las que conecta
const m = materiasDelAlumno(
  [
    { semestre: 9, nombre: "Aprendizaje Automático", descripcion: null, letras: "I" },
    { semestre: 8, nombre: "Programación de Aplicaciones Móviles", descripcion: "Apps", letras: "RA" },
    { semestre: 8, nombre: "Ciencia de Datos", descripcion: null, letras: "IC" },
  ],
  "IES",
);
assert.deepEqual(m.map((x) => x.nombre), ["Programación de Aplicaciones Móviles", "Ciencia de Datos", "Aprendizaje Automático"]);
assert.deepEqual(m[0].afines, []);
assert.deepEqual(m[1].afines, ["I"]);

assert.equal(nombresLetras(["I"]), "Investigador");
assert.equal(nombresLetras(["I", "E", "S"]), "Investigador, Emprendedor y Social");
console.log("perfil OK");
