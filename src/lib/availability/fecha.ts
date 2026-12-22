const MESES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// El nombre de la zona entre paréntesis varía según el idioma, por eso se ignora.
const PATRON =
  /^[A-Z][a-z]{2} ([A-Z][a-z]{2}) (\d{2}) (\d{4}) (\d{2}):(\d{2}):(\d{2}) GMT([+-])(\d{2})(\d{2})(?: \(.*\))?$/;

/**
 * Convierte la fecha de un encabezado a ISO 8601 con offset.
 * Trabaja sobre el texto para no depender de la zona horaria del equipo.
 */
export function parsearFecha(texto: string): string {
  const partes = PATRON.exec(texto.trim());
  if (!partes) throw new Error(`Fecha no válida: "${texto}"`);

  const [, nombreMes, dia, anio, hora, minuto, segundo, signo, offH, offM] =
    partes;
  const mes = String(MESES.indexOf(nombreMes) + 1).padStart(2, "0");
  const local = `${anio}-${mes}-${dia}T${hora}:${minuto}:${segundo}`;

  // Date desborda valores imposibles (30 de febrero); si el texto cambia, no existe.
  const control = new Date(`${local}Z`);
  if (Number.isNaN(control.getTime()) || !control.toISOString().startsWith(local)) {
    throw new Error(`Fecha no válida: "${texto}"`);
  }

  return `${local}${signo}${offH}:${offM}`;
}
