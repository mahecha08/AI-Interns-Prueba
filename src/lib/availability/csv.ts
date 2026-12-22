import { parsearFecha } from "./fecha.ts";
import type { Punto } from "./tipos.ts";

const COLUMNAS_FIJAS = [
  "Plot name",
  "metric (sf_metric)",
  "Value Prefix",
  "Value Suffix",
];

// Más estricto que Number(), que aceptaría "0x1A", "1e3" o "Infinity".
const NUMERO = /^-?\d+(\.\d+)?$/;

/**
 * Convierte el contenido de un CSV en formato ancho a puntos.
 * Las exportaciones no usan comillas, así que basta con separar por comas.
 */
export function parsearCsv(contenido: string): Punto[] {
  const filas = contenido
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((fila) => fila.trim() !== "")
    .map((fila) => fila.split(","));

  if (filas.length !== 2) {
    throw new Error(`Formato inesperado: se esperaban 2 filas y hay ${filas.length}`);
  }

  const [encabezado, valores] = filas;
  if (!COLUMNAS_FIJAS.every((nombre, i) => encabezado[i] === nombre)) {
    throw new Error(`Encabezado inesperado: se esperaba "${COLUMNAS_FIJAS.join(",")}"`);
  }
  if (encabezado.length !== valores.length) {
    throw new Error(
      `El encabezado tiene ${encabezado.length} columnas y la fila de valores ${valores.length}`,
    );
  }

  const puntos: Punto[] = [];
  for (let i = COLUMNAS_FIJAS.length; i < encabezado.length; i++) {
    const celda = valores[i].trim();
    if (celda === "") continue;

    const timestamp = parsearFecha(encabezado[i]);
    if (!NUMERO.test(celda)) {
      throw new Error(`Valor no numérico "${celda}" en ${timestamp}`);
    }
    puntos.push({ timestamp, value: Number(celda) });
  }
  return puntos;
}
