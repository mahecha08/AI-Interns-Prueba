import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parsearCsv } from "../src/lib/availability/csv.ts";
import { detectarHuecos } from "../src/lib/availability/huecos.ts";
import { unirPuntos, type Fuente } from "../src/lib/availability/unir.ts";

const raiz = join(import.meta.dirname, "..");
const carpetaCsv = join(raiz, "data", "raw");
const salida = join(raiz, "data", "availability.json");

// Orden fijo para que los mensajes de error sean reproducibles en cualquier equipo.
const archivos = readdirSync(carpetaCsv)
  .filter((nombre) => nombre.toLowerCase().endsWith(".csv"))
  .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

// Evita sobrescribir el conjunto con un arreglo vacío si faltan los CSV.
if (archivos.length === 0) {
  throw new Error(`No hay archivos CSV en ${carpetaCsv}`);
}

const fuentes: Fuente[] = archivos.map((nombre) => {
  try {
    return { nombre, puntos: parsearCsv(readFileSync(join(carpetaCsv, nombre), "utf8")) };
  } catch (error) {
    throw new Error(`Error en ${nombre}: ${(error as Error).message}`, { cause: error });
  }
});

const { puntos, duplicados } = unirPuntos(fuentes);
const huecos = detectarHuecos(puntos);

writeFileSync(salida, JSON.stringify(puntos));

console.log(`Archivos:   ${archivos.length}`);
console.log(`Puntos:     ${puntos.length}`);
console.log(`Duplicados: ${duplicados}`);
console.log(`Huecos:     ${huecos.length}`);
console.log(`Rango:      ${puntos[0]?.timestamp} a ${puntos.at(-1)?.timestamp}`);
