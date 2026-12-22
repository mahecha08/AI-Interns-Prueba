// Formatos escritos a mano: Intl y Date local pueden variar entre el servidor y el navegador.
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export function formatearNumero(valor: number): string {
  return String(Math.round(valor)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function formatearCompacto(valor: number): string {
  const conDecimal = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");
  if (valor >= 1_000_000) return `${conDecimal(valor / 1_000_000)} M`;
  if (valor >= 10_000) return `${conDecimal(valor / 1000)} mil`;
  return formatearNumero(valor);
}

/** "2026-02-01" -> "dom 1 feb". */
export function formatearFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const diaSemana = new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay();
  return `${DIAS[diaSemana]} ${dia} ${MESES[mes - 1]}`;
}

/** Recibe un ISO 8601 ya escrito en hora de Colombia. */
export function formatearMomento(inicio: string): string {
  return `${formatearFecha(inicio.slice(0, 10))}, ${inicio.slice(11, 16)}`;
}
