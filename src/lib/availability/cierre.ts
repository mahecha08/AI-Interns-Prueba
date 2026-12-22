/** El último intervalo antes del cierre queda incompleto y aparenta una caída. */
export function esCierreNocturno(inicio: string): boolean {
  const hora = inicio.slice(11, 16);
  return hora === "00:00" || hora === "00:05";
}
