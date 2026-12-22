import { detectarHuecos } from "./huecos.ts";
import { MINUTOS_POR_INTERVALO } from "./intervalos.ts";
import type { Intervalo } from "./tipos.ts";

export interface Caida {
  /** Inicio del intervalo previo. */
  desde: string;
  /** Inicio del intervalo donde se ve la caída. */
  hasta: string;
  promedioAnterior: number;
  promedioActual: number;
  /** Positivo: 25 significa que el promedio bajó un 25 %. */
  porcentaje: number;
}

export interface OpcionesCaidas {
  umbralPorcentaje?: number;
  valorMinimo?: number;
  limite?: number;
  /** Tamaño con el que se agruparon los intervalos, para reconocer los huecos. */
  minutos?: number;
}

// Menos del 2 % del máximo observado (~6,2 millones) y muy por debajo de la mediana
// (~3,5 millones): en niveles tan bajos un cambio pequeño da porcentajes enormes.
const VALOR_MINIMO = 100_000;

/**
 * Caídas del promedio entre intervalos consecutivos, de mayor a menor.
 * Requiere los intervalos ordenados por tiempo.
 */
export function detectarCaidas(
  intervalos: Intervalo[],
  {
    umbralPorcentaje = 10,
    valorMinimo = VALOR_MINIMO,
    limite,
    minutos = MINUTOS_POR_INTERVALO,
  }: OpcionesCaidas = {},
): Caida[] {
  const trasHueco = new Set(
    detectarHuecos(
      intervalos.map(({ inicio }) => ({ timestamp: inicio, value: 0 })),
      minutos * 60,
    ).map((hueco) => hueco.hasta),
  );

  const caidas: Caida[] = [];
  for (let i = 1; i < intervalos.length; i++) {
    const previo = intervalos[i - 1];
    const actual = intervalos[i];
    const promedioAnterior = previo.suma / previo.cantidad;
    if (trasHueco.has(actual.inicio)) continue;
    if (promedioAnterior <= 0 || promedioAnterior < valorMinimo) continue;

    const promedioActual = actual.suma / actual.cantidad;
    const porcentaje = ((promedioAnterior - promedioActual) / promedioAnterior) * 100;
    if (porcentaje < umbralPorcentaje) continue;

    caidas.push({
      desde: previo.inicio,
      hasta: actual.inicio,
      promedioAnterior,
      promedioActual,
      porcentaje,
    });
  }

  return caidas.sort((a, b) => b.porcentaje - a.porcentaje).slice(0, limite);
}
