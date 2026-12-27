// Ejecutar: node lib/inactividad.test.ts
import assert from "node:assert/strict";
import { AVISO_MS, cookieActividad, leerActividad, LIMITE_MS, segundosParaCierre } from "./inactividad.ts";

assert.equal(segundosParaCierre(0), null); // recién activo: sin aviso
assert.equal(segundosParaCierre(LIMITE_MS - AVISO_MS - 1), null); // justo antes del aviso
assert.equal(segundosParaCierre(LIMITE_MS - AVISO_MS), 60); // empieza el aviso con 60 s
assert.equal(segundosParaCierre(LIMITE_MS - 500), 1); // redondea hacia arriba
assert.equal(segundosParaCierre(LIMITE_MS + 10_000), 0); // nunca negativo
const { name, value, maxAge } = cookieActividad(1234);
assert.equal(maxAge, 900); // la cookie caduca a los 15 min
assert.equal(leerActividad(`otra=1; ${name}=${value}; mas=2`), 1234);
assert.equal(leerActividad("otra=1"), null); // caducada
assert.equal(leerActividad(`${name}=abc`), null); // alterada
console.log("inactividad OK");
