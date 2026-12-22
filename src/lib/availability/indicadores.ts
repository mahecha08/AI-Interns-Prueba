import type { Intervalo } from "./tipos.ts";

export interface Extremo {
  valor: number;
  /** Inicio del intervalo donde ocurre (el primero, si se repite). */
  inicio: string;
}

export interface Resumen {
  promedio: number;
  minimo: Extremo;
  maximo: Extremo;
  cantidad: number;
}

export interface PerfilHora {
  /** 0 a 23, hora de Colombia. */
  hora: number;
  promedio: number;
  cantidad: number;
}

export interface ResumenDia {
  /** "YYYY-MM-DD" en hora de Colombia. */
  fecha: string;
  promedio: number;
  minimo: number;
  maximo: number;
}

/** Resume los intervalos, ponderando el promedio por cantidad de muestras. */
export function resumir(intervalos: Intervalo[]): Resumen | null {
  if (intervalos.length === 0) return null;

  let [menor, mayor] = [intervalos[0], intervalos[0]];
  let suma = 0;
  let cantidad = 0;
  for (const intervalo of intervalos) {
    if (intervalo.minimo < menor.minimo) menor = intervalo;
    if (intervalo.maximo > mayor.maximo) mayor = intervalo;
    suma += intervalo.suma;
    cantidad += intervalo.cantidad;
  }

  return {
    promedio: suma / cantidad,
    minimo: { valor: menor.minimo, inicio: menor.inicio },
    maximo: { valor: mayor.maximo, inicio: mayor.inicio },
    cantidad,
  };
}

/** Resume cada grupo de intervalos que comparten clave, en orden de clave. */
function resumirPor(
  intervalos: Intervalo[],
  clave: (intervalo: Intervalo) => string,
): [string, Resumen][] {
  const grupos = new Map<string, Intervalo[]>();
  for (const intervalo of intervalos) {
    const k = clave(intervalo);
    const grupo = grupos.get(k);
    if (grupo) grupo.push(intervalo);
    else grupos.set(k, [intervalo]);
  }
  return [...grupos]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, grupo]) => [k, resumir(grupo)!]);
}

/** Promedio por hora del día; las horas sin datos no aparecen. */
export function perfilPorHora(intervalos: Intervalo[]): PerfilHora[] {
  return resumirPor(intervalos, ({ inicio }) => inicio.slice(11, 13)).map(
    ([hora, { promedio, cantidad }]) => ({ hora: Number(hora), promedio, cantidad }),
  );
}

export function promedioPorDia(intervalos: Intervalo[]): ResumenDia[] {
  return resumirPor(intervalos, ({ inicio }) => inicio.slice(0, 10)).map(
    ([fecha, { promedio, minimo, maximo }]) => ({
      fecha,
      promedio,
      minimo: minimo.valor,
      maximo: maximo.valor,
    }),
  );
}
