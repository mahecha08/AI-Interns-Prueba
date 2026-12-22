export interface Punto {
  /** ISO 8601 con offset, ej. 2026-02-01T06:59:40-05:00 */
  timestamp: string;
  value: number;
}

export interface Intervalo {
  /** Comienzo del intervalo, ISO 8601 en hora de Colombia (-05:00). */
  inicio: string;
  minimo: number;
  maximo: number;
  /** Suma y cantidad permiten promediar varios intervalos sin sesgo. */
  suma: number;
  cantidad: number;
}
