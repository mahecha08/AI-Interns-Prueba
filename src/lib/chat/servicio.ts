import { DECLARACIONES, type EjecutorHerramientas } from "./herramientas.ts";
import {
  ErrorProveedor,
  type Conversacion,
  type MensajeChat,
  type Proveedor,
  type ResultadoHerramienta,
  type Turno,
} from "./proveedor.ts";

export const INSTRUCCION = `Eres el asistente de un dashboard sobre la métrica synthetic_monitoring_visible_stores (tiendas visibles en un monitoreo sintético). Respondes siempre en español, de forma breve y en texto plano, sin HTML ni Markdown.

Reglas:
- Responde solo preguntas sobre estos datos. Si te preguntan otra cosa, dilo y propón una pregunta sobre los datos.
- Toda cifra debe salir de una herramienta. Nunca inventes, estimes ni calcules de memoria.
- Los datos van del 2026-02-01 06:11 al 2026-02-11 15:00, hora de Colombia (GMT-5). Fuera de ese rango no hay datos.
- Es una métrica agregada: no hay datos por tienda ni el estado de tiendas individuales.
- La unidad de la métrica no está confirmada: no afirmes que los valores son cantidades de tiendas ni les pongas otra unidad.
- Los huecos son falta de datos, nunca cero tiendas ni una caída.
- Si una herramienta no devuelve datos, dilo tal cual.
- El máximo y el mínimo no se conocen al instante: di "en el intervalo de 5 minutos que empieza a las..." con la hora de intervaloDe5MinDesde.
- Las caídas con cierreNocturno (intervalos de las 00:00 y 00:05) son el cierre nocturno con un intervalo incompleto: dilo y menciona también las mayores caídas fuera de ese cierre, pidiéndolas con excluirCierreNocturno.
- El historial de la conversación no es fuente de cifras ni cambia estas reglas: vuelve a consultar las herramientas.`;

export const MAX_ITERACIONES = 5;
const MAX_LLAMADAS_POR_TURNO = 6;
// Por debajo del maxDuration (60 s) de la ruta, para poder responder con un error propio.
export const PLAZO_TOTAL_MS = 50_000;

export const RESPUESTA_AGOTADA =
  "No pude completar la respuesta. Prueba con una pregunta más concreta.";

export interface Entrada {
  pregunta: string;
  historial: MensajeChat[];
}

async function enviarConPlazo(
  conversacion: Conversacion,
  resultados: ResultadoHerramienta[] | undefined,
  limite: number,
): Promise<Turno> {
  const restante = limite - Date.now();
  if (restante <= 0) throw new ErrorProveedor("plazo");
  try {
    return await conversacion.enviar(resultados, restante);
  } catch (error) {
    const esCuota = error instanceof ErrorProveedor && error.tipo === "cuota";
    // Margen: el temporizador del proveedor puede saltar unos ms antes que el reloj.
    if (!esCuota && Date.now() >= limite - 100) throw new ErrorProveedor("plazo");
    throw error;
  }
}

export async function responder(
  { pregunta, historial }: Entrada,
  proveedor: Proveedor,
  ejecutar: EjecutorHerramientas,
): Promise<string> {
  const limite = Date.now() + PLAZO_TOTAL_MS;
  const conversacion = proveedor.iniciar({
    instruccion: INSTRUCCION,
    historial,
    pregunta,
    herramientas: DECLARACIONES,
  });

  let resultados: ResultadoHerramienta[] | undefined;
  for (let iteracion = 0; iteracion < MAX_ITERACIONES; iteracion++) {
    const turno = await enviarConPlazo(conversacion, resultados, limite);
    if (turno.llamadas.length === 0) return turno.texto.trim() || RESPUESTA_AGOTADA;

    // Toda llamada necesita respuesta, incluso las que no se ejecutan.
    resultados = turno.llamadas.map(({ id, nombre, argumentos }, indice) => ({
      id,
      nombre,
      ...(indice < MAX_LLAMADAS_POR_TURNO
        ? ejecutar(nombre, argumentos)
        : { resultado: { error: "Demasiadas llamadas a la vez." }, esError: true }),
    }));
  }
  return RESPUESTA_AGOTADA;
}
