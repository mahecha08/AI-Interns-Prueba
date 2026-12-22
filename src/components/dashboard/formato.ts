// Formatos escritos a mano: Intl puede variar entre el servidor y el navegador.
export { formatearFecha, formatearMomento } from "../../lib/fechas.ts";

export function formatearNumero(valor: number): string {
  return String(Math.round(valor)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function formatearCompacto(valor: number): string {
  const conDecimal = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");
  if (valor >= 1_000_000) return `${conDecimal(valor / 1_000_000)} M`;
  if (valor >= 10_000) return `${conDecimal(valor / 1000)} mil`;
  return formatearNumero(valor);
}
