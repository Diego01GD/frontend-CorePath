"use client";

import { useEffect } from "react";
import { api } from "@/lib/api";

// Pide los ítems del test mientras el alumno lee /comenzar; /test los toma ya listos
export default function PrecargaTest() {
  useEffect(() => {
    api.itemsTest().catch(() => {}); // si falla, /test los vuelve a pedir y muestra el error ahí
  }, []);
  return null;
}
