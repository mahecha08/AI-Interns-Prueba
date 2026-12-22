import type { Punto } from "./tipos.ts";

export interface Hueco {
  /** Último punto antes del hueco. */
  desde: string;
  /** Primer punto después del hueco. */
  hasta: string;
  segundos: number;
}

// Intervalo de muestreo de la métrica.
const UMBRAL_SEGUNDOS = 10;

/** Detecta huecos entre puntos consecutivos; requiere los puntos ya ordenados. */
export function detectarHuecos(
  puntos: Punto[],
  umbralSegundos = UMBRAL_SEGUNDOS,
): Hueco[] {
  const huecos: Hueco[] = [];
  for (let i = 1; i < puntos.length; i++) {
    const desde = puntos[i - 1].timestamp;
    const hasta = puntos[i].timestamp;
    const segundos = (Date.parse(hasta) - Date.parse(desde)) / 1000;
    if (segundos > umbralSegundos) huecos.push({ desde, hasta, segundos });
  }
  return huecos;
}
