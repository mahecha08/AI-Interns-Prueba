// Solo servidor: aquí se lee la clave. Nunca se devuelve ni se registra.
import { cargarPuntos } from "../../../lib/availability/datos.ts";
import { crearProveedorGemini } from "../../../lib/chat/gemini.ts";
import { crearEjecutor, type EjecutorHerramientas } from "../../../lib/chat/herramientas.ts";
import { ErrorProveedor } from "../../../lib/chat/proveedor.ts";
import { responder } from "../../../lib/chat/servicio.ts";
import { validarEntrada } from "../../../lib/chat/validacion.ts";

export const maxDuration = 60;

// Holgado para 10 mensajes de 4000 caracteres; descarta cuerpos enormes antes de analizarlos.
const MAX_CUERPO = 100_000;

let ejecutor: EjecutorHerramientas | undefined;

const fallo = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  let cuerpo: unknown;
  try {
    const texto = await request.text();
    if (texto.length > MAX_CUERPO) return fallo("La petición es demasiado grande.", 413);
    cuerpo = JSON.parse(texto);
  } catch {
    return fallo("La petición no es válida.", 400);
  }

  const entrada = validarEntrada(cuerpo);
  if (!entrada.ok) return fallo(entrada.error, 400);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return fallo("El chat no está configurado: falta la clave GEMINI_API_KEY en el servidor.", 503);
  }

  try {
    ejecutor ??= crearEjecutor(cargarPuntos());
    const proveedor = crearProveedorGemini({ apiKey, modelo: process.env.GEMINI_MODEL });
    const respuesta = await responder(entrada, proveedor, ejecutor);
    return Response.json({ respuesta });
  } catch (error) {
    // Solo tipo y código: el mensaje original podría contener datos sensibles.
    const estado = error instanceof ErrorProveedor ? error.estado : undefined;
    console.error("chat: fallo al responder", error instanceof Error ? error.name : "desconocido", estado ?? "");
    if (error instanceof ErrorProveedor && error.tipo === "cuota") {
      return fallo("Se agotó la cuota gratuita del asistente. Inténtalo de nuevo más tarde.", 429);
    }
    if (error instanceof ErrorProveedor && error.tipo === "plazo") {
      return fallo("El asistente tardó demasiado en responder. Prueba con una pregunta más concreta.", 504);
    }
    return fallo("No se pudo obtener una respuesta. Inténtalo de nuevo.", 500);
  }
}
