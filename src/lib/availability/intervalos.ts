import type { Intervalo, Punto } from "./tipos.ts";

export const MINUTOS_POR_INTERVALO = 5;

// Colombia no tiene horario de verano, así que el desfase es fijo.
const DESFASE_MS = -5 * 60 * 60 * 1000;

function inicioEnColombia(instante: number, duracionMs: number): string {
  const local = Math.floor((instante + DESFASE_MS) / duracionMs) * duracionMs;
  return `${new Date(local).toISOString().slice(0, 19)}-05:00`;
}

/** Agrupa los puntos en intervalos ordenados por tiempo; los huecos no generan intervalos. */
export function agruparPorIntervalo(
  puntos: Punto[],
  minutos = MINUTOS_POR_INTERVALO,
): Intervalo[] {
  // Con otros tamaños los cortes se correrían de un día a otro.
  if (!Number.isInteger(minutos) || minutos <= 0 || 1440 % minutos !== 0) {
    throw new Error(`Intervalo no válido: ${minutos} minutos`);
  }

  const porInicio = new Map<string, Intervalo>();
  for (const { timestamp, value } of puntos) {
    const inicio = inicioEnColombia(Date.parse(timestamp), minutos * 60_000);
    const previo = porInicio.get(inicio);
    if (previo) {
      previo.minimo = Math.min(previo.minimo, value);
      previo.maximo = Math.max(previo.maximo, value);
      previo.suma += value;
      previo.cantidad++;
    } else {
      porInicio.set(inicio, { inicio, minimo: value, maximo: value, suma: value, cantidad: 1 });
    }
  }

  // Mismo formato y desfase: el orden del texto es el orden del tiempo.
  return [...porInicio.values()].sort((a, b) => a.inicio.localeCompare(b.inicio));
}

/** Filtra por fechas "YYYY-MM-DD" en hora de Colombia, ambas inclusive. */
export function filtrarPorFecha(
  intervalos: Intervalo[],
  desde?: string,
  hasta?: string,
): Intervalo[] {
  return intervalos.filter(({ inicio }) => {
    const fecha = inicio.slice(0, 10);
    return (!desde || fecha >= desde) && (!hasta || fecha <= hasta);
  });
}
