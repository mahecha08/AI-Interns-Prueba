// Lee la respuesta de /api/chat en el navegador.
export const DEMASIADAS_PREGUNTAS =
  "Has hecho demasiadas preguntas seguidas. Espera un minuto e inténtalo de nuevo.";
export const SIN_CONEXION = "No se pudo conectar con el asistente. Inténtalo de nuevo.";

/** Devuelve la respuesta o lanza un Error con un mensaje en español para mostrar. */
export async function leerRespuesta(res: Response): Promise<string> {
  // El firewall de Vercel responde sin JSON, así que el cuerpo puede no analizarse.
  const datos: { respuesta?: string; error?: string } | null = await res.json().catch(() => null);
  if (res.ok && datos?.respuesta) return datos.respuesta;
  if (datos?.error) throw new Error(datos.error);
  throw new Error(res.status === 429 ? DEMASIADAS_PREGUNTAS : SIN_CONEXION);
}
