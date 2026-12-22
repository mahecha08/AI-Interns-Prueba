// Fechas en español escritas a mano: Intl y Date local varían según el equipo.
// Los textos ISO ya vienen en hora de Colombia, así que se leen sin convertir zonas.
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

export interface Periodo {
  /** "YYYY-MM-DD", hora de Colombia, ambas inclusive. */
  desde: string;
  hasta: string;
}

function partes(fecha: string) {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const diaSemana = new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay();
  return { dia, diaSemana: DIAS[diaSemana], mes: MESES[mes - 1] };
}

export function esFechaReal(valor: unknown): valor is string {
  if (typeof valor !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;
  const control = new Date(`${valor}T00:00:00Z`);
  // Date desborda fechas imposibles (30 de febrero).
  return !Number.isNaN(control.getTime()) && control.toISOString().startsWith(valor);
}

/** "2026-02-01" -> "dom 1 feb". */
export function formatearFecha(fecha: string): string {
  const { dia, diaSemana, mes } = partes(fecha);
  return `${diaSemana.slice(0, 3)} ${dia} ${mes.slice(0, 3)}`;
}

/** Recibe un ISO 8601 ya escrito en hora de Colombia. */
export function formatearMomento(inicio: string): string {
  return `${formatearFecha(inicio.slice(0, 10))}, ${inicio.slice(11, 16)}`;
}

/** "2026-02-06" -> "viernes 6 de febrero". */
export function formatearFechaLarga(fecha: string): string {
  const { dia, diaSemana, mes } = partes(fecha);
  return `${diaSemana} ${dia} de ${mes}`;
}

/** Como `formatearMomento`, en largo: "viernes 6 de febrero, 16:00". */
export function formatearMomentoLargo(inicio: string): string {
  return `${formatearFechaLarga(inicio.slice(0, 10))}, ${inicio.slice(11, 16)}`;
}

export function describirPeriodo({ desde, hasta }: Periodo): string {
  return desde === hasta
    ? formatearFechaLarga(desde)
    : `del ${formatearFechaLarga(desde)} al ${formatearFechaLarga(hasta)}`;
}
