// Solo servidor: recibe la clave de la API.
import { GoogleGenAI, type Interactions } from "@google/genai";
import { ErrorProveedor, type Proveedor } from "./proveedor.ts";

export const MODELO_POR_DEFECTO = "gemini-3.5-flash-lite";
const TIEMPO_MAXIMO_MS = 30_000;

export interface OpcionesGemini {
  apiKey: string;
  modelo?: string;
  /** Solo para pruebas con un servidor local. */
  urlBase?: string;
}

function convertirError(error: unknown): ErrorProveedor {
  if (error instanceof ErrorProveedor) return error;
  const estado = (error as { status?: unknown } | null)?.status;
  const codigo = typeof estado === "number" ? estado : undefined;
  return new ErrorProveedor(codigo === 429 ? "cuota" : "fallo", codigo);
}

export function crearProveedorGemini({ apiKey, modelo, urlBase }: OpcionesGemini): Proveedor {
  const cliente = new GoogleGenAI({
    apiKey,
    ...(urlBase ? { httpOptions: { baseUrl: urlBase } } : {}),
  });

  return {
    iniciar({ instruccion, historial, pregunta, herramientas }) {
      const texto = (contenido: string) => [{ type: "text" as const, text: contenido }];
      // Sin estado en el servidor (store: false): se reenvían todos los pasos.
      const pasos: Interactions.Step[] = [
        ...historial.map(({ rol, texto: contenido }) => ({
          type: rol === "usuario" ? ("user_input" as const) : ("model_output" as const),
          content: texto(contenido),
        })),
        { type: "user_input" as const, content: texto(pregunta) },
      ];
      const tools = herramientas.map((h) => ({
        type: "function" as const,
        name: h.nombre,
        description: h.descripcion,
        parameters: h.parametros,
      }));

      return {
        async enviar(resultados = [], tiempoMaximoMs = TIEMPO_MAXIMO_MS) {
          for (const { id, nombre, resultado, esError } of resultados) {
            pasos.push({
              type: "function_result",
              call_id: id,
              name: nombre,
              result: JSON.stringify(resultado),
              is_error: esError,
            });
          }

          try {
            const interaccion = await cliente.interactions.create(
              {
                model: modelo || MODELO_POR_DEFECTO,
                input: pasos,
                system_instruction: instruccion,
                tools,
                store: false,
              },
              // Sin reintentos: un 429 se informa de inmediato y no gasta más cuota.
              {
                timeout_ms: Math.min(tiempoMaximoMs, TIEMPO_MAXIMO_MS),
                retries: { strategy: "none" },
              },
            );
            const nuevos = (interaccion.steps ?? []) as Interactions.Step[];
            // Los pasos se reenvían intactos: llevan las firmas de razonamiento.
            pasos.push(...nuevos);

            const llamadas = nuevos.flatMap((paso) =>
              paso.type === "function_call"
                ? [{ id: paso.id, nombre: paso.name, argumentos: paso.arguments }]
                : [],
            );
            const respuesta = interaccion.output_text ?? "";
            if (llamadas.length === 0 && !respuesta) throw new ErrorProveedor("fallo");
            return { texto: respuesta, llamadas };
          } catch (error) {
            throw convertirError(error);
          }
        },
      };
    },
  };
}
