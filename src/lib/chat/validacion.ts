// Límites compartidos por la ruta y la ventana de chat: protegen la cuota gratuita.
import type { MensajeChat } from "./proveedor.ts";

export const MAX_PREGUNTA = 500;
export const MAX_HISTORIAL = 10;
/** Las respuestas del asistente pueden ser más largas que una pregunta. */
export const MAX_MENSAJE = 4000;

export type Validacion =
  | { ok: true; pregunta: string; historial: MensajeChat[] }
  | { ok: false; error: string };

export function validarEntrada(cuerpo: unknown): Validacion {
  const fallo = (error: string): Validacion => ({ ok: false, error });
  if (typeof cuerpo !== "object" || cuerpo === null || Array.isArray(cuerpo)) {
    return fallo("La petición no es válida.");
  }
  const { pregunta, historial = [] } = cuerpo as Record<string, unknown>;

  if (typeof pregunta !== "string" || !pregunta.trim()) return fallo("Escribe una pregunta.");
  if (pregunta.length > MAX_PREGUNTA) {
    return fallo(`La pregunta admite como máximo ${MAX_PREGUNTA} caracteres.`);
  }
  if (!Array.isArray(historial) || historial.length > MAX_HISTORIAL) {
    return fallo(`El historial admite como máximo ${MAX_HISTORIAL} mensajes.`);
  }

  const mensajes: MensajeChat[] = [];
  for (const mensaje of historial) {
    const { rol, texto } = (mensaje ?? {}) as Record<string, unknown>;
    if (rol !== "usuario" && rol !== "asistente") return fallo("El historial no es válido.");
    if (typeof texto !== "string" || !texto.trim() || texto.length > MAX_MENSAJE) {
      return fallo("El historial no es válido.");
    }
    mensajes.push({ rol, texto });
  }

  return { ok: true, pregunta: pregunta.trim(), historial: mensajes };
}
