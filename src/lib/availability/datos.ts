// Solo servidor: importar este módulo desde el navegador metería todos los puntos en el paquete.
import puntos from "../../../data/availability.json" with { type: "json" };
import type { Punto } from "./tipos.ts";

export function cargarPuntos(): Punto[] {
  return puntos;
}
