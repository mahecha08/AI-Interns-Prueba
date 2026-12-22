// Transformaciones puras para los gráficos. Rutas relativas para que Vitest las resuelva sin alias.
import { detectarHuecos } from "../../lib/availability/huecos.ts";
import { perfilPorHora } from "../../lib/availability/indicadores.ts";
import { MINUTOS_POR_INTERVALO } from "../../lib/availability/intervalos.ts";
import type { Intervalo } from "../../lib/availability/tipos.ts";
import { formatearFecha, formatearMomento } from "./formato.ts";

export interface Rango {
  /** "YYYY-MM-DD"; vacío significa sin límite. */
  desde: string;
  hasta: string;
}

export interface PuntoSerie {
  /** Milisegundos desde la época: el eje numérico mantiene la proporción de los huecos. */
  t: number;
  valor: number | null;
  /** Sin vecinos con dato: hay que dibujarlo como punto porque no forma línea. */
  aislado: boolean;
}

export interface Serie {
  /** Tamaño de cada punto dibujado. */
  minutos: number;
  puntos: PuntoSerie[];
}

const HORA_MS = 3_600_000;
// Colombia no tiene horario de verano.
const DESFASE_MS = -5 * HORA_MS;

/** ISO 8601 en hora de Colombia a partir de un instante. */
function enColombia(t: number): string {
  return `${new Date(t + DESFASE_MS).toISOString().slice(0, 19)}-05:00`;
}

const alinear = (t: number, paso: number) =>
  Math.floor((t + DESFASE_MS) / paso) * paso - DESFASE_MS;

export function rangoDeDatos(intervalos: Intervalo[]): Rango {
  return {
    desde: intervalos[0]?.inicio.slice(0, 10) ?? "",
    hasta: intervalos.at(-1)?.inicio.slice(0, 10) ?? "",
  };
}

export function acotarRango({ desde, hasta }: Rango, limites: Rango): Rango {
  const acotar = (fecha: string, porDefecto: string) => {
    if (!fecha) return porDefecto;
    if (fecha < limites.desde) return limites.desde;
    return fecha > limites.hasta ? limites.hasta : fecha;
  };
  return { desde: acotar(desde, limites.desde), hasta: acotar(hasta, limites.hasta) };
}

/** Reagrupa para no pasar de `maxPuntos` (tope de 60 min, para no ocultar el hueco nocturno). */
export function serieTemporal(intervalos: Intervalo[], maxPuntos = 600): Serie {
  const minutos =
    [MINUTOS_POR_INTERVALO, 15, 30].find(
      (m) => intervalos.length / (m / MINUTOS_POR_INTERVALO) <= maxPuntos,
    ) ?? 60;
  const paso = minutos * 60_000;

  const grupos = new Map<number, { suma: number; cantidad: number }>();
  for (const { inicio, suma, cantidad } of intervalos) {
    const t = alinear(Date.parse(inicio), paso);
    const grupo = grupos.get(t) ?? { suma: 0, cantidad: 0 };
    grupo.suma += suma;
    grupo.cantidad += cantidad;
    grupos.set(t, grupo);
  }

  const huecos = new Set(
    detectarHuecos(
      [...grupos.keys()].map((t) => ({ timestamp: enColombia(t), value: 0 })),
      minutos * 60,
    ).map((hueco) => Date.parse(hueco.desde)),
  );

  const puntos: PuntoSerie[] = [];
  let trasCorte = true;
  for (const [t, { suma, cantidad }] of grupos) {
    const ultimoDelTramo = huecos.has(t) || !grupos.has(t + paso);
    puntos.push({ t, valor: suma / cantidad, aislado: trasCorte && ultimoDelTramo });
    if (huecos.has(t)) puntos.push({ t: t + paso, valor: null, aislado: false });
    trasCorte = huecos.has(t);
  }
  return { minutos, puntos };
}

const PASOS_HORAS = [1, 2, 3, 6, 12, 24, 48, 72, 168, 336, 720];

export function ticksDeTiempo(inicio: number, fin: number, maximo = 8): number[] {
  const horas = PASOS_HORAS.find((h) => (fin - inicio) / (h * HORA_MS) <= maximo) ?? 720;
  const paso = horas * HORA_MS;
  let t = alinear(inicio, paso);
  if (t < inicio) t += paso;

  const ticks: number[] = [];
  for (; t <= fin; t += paso) ticks.push(t);
  return ticks;
}

export function etiquetaDeTiempo(t: number): string {
  const momento = enColombia(t);
  const hora = momento.slice(11, 16);
  return hora === "00:00" ? formatearFecha(momento.slice(0, 10)).slice(4) : hora;
}

export function momentoDe(t: number): string {
  return formatearMomento(enColombia(t));
}

export function perfilDe24Horas(intervalos: Intervalo[]) {
  const porHora = new Map(perfilPorHora(intervalos).map((p) => [p.hora, p.promedio]));
  return Array.from({ length: 24 }, (_, hora) => ({
    hora: String(hora).padStart(2, "0"),
    promedio: porHora.get(hora) ?? null,
  }));
}

/** El último intervalo antes del cierre queda incompleto y aparenta una caída. */
export function esCierreNocturno(inicio: string): boolean {
  const hora = inicio.slice(11, 16);
  return hora === "00:00" || hora === "00:05";
}
