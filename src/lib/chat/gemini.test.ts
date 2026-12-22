// Prueba el SDK real contra un servidor local: verifica la forma de las peticiones sin clave ni red.
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { crearProveedorGemini } from "./gemini.ts";

type Peticion = { url: string; cuerpo: Record<string, unknown> };
let servidor: Server;
let urlBase: string;
let peticiones: Peticion[] = [];
let respuestas: [number, unknown][] = [];

beforeAll(async () => {
  servidor = createServer((req, res) => {
    let texto = "";
    req.on("data", (trozo) => (texto += trozo));
    req.on("end", () => {
      peticiones.push({ url: req.url!, cuerpo: JSON.parse(texto) });
      const [estado, cuerpo] = respuestas.shift() ?? [500, {}];
      res.writeHead(estado, { "content-type": "application/json" });
      res.end(JSON.stringify(cuerpo));
    });
  });
  await new Promise<void>((listo) => servidor.listen(0, "127.0.0.1", listo));
  urlBase = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});
afterAll(() => new Promise((listo) => servidor.close(listo)));
beforeEach(() => {
  peticiones = [];
  respuestas = [];
});

const solicitud = {
  instruccion: "instrucción",
  historial: [{ rol: "asistente" as const, texto: "antes" }],
  pregunta: "¿Máximo?",
  herramientas: [{ nombre: "resumen_rango", descripcion: "d", parametros: { type: "object" } }],
};
const interaccion = (steps: unknown[]) => ({ id: "i", status: "completed", steps });

describe("crearProveedorGemini", () => {
  it("devuelve los resultados junto con los pasos del modelo intactos", async () => {
    const firma = { type: "thought", signature: "ZmlybWE=" };
    const llamada = { type: "function_call", id: "c1", name: "resumen_rango", arguments: {} };
    respuestas = [
      [200, interaccion([firma, llamada])],
      [200, interaccion([{ type: "model_output", content: [{ type: "text", text: "Es 5." }] }])],
    ];
    const conversacion = crearProveedorGemini({ apiKey: "falsa", urlBase }).iniciar(solicitud);

    const primero = await conversacion.enviar();
    expect(primero.llamadas).toEqual([{ id: "c1", nombre: "resumen_rango", argumentos: {} }]);
    const segundo = await conversacion.enviar([
      { id: "c1", nombre: "resumen_rango", resultado: { maximo: 5 }, esError: false },
    ]);
    expect(segundo).toEqual({ texto: "Es 5.", llamadas: [] });

    expect(peticiones[0].url).toContain("/interactions");
    expect(peticiones[1].cuerpo).toMatchObject({
      model: "gemini-3.5-flash-lite",
      store: false,
      system_instruction: "instrucción",
      tools: [{ type: "function", name: "resumen_rango" }],
      input: [
        { type: "model_output" },
        { type: "user_input" },
        firma,
        llamada,
        { type: "function_result", call_id: "c1", result: '{"maximo":5}' },
      ],
    });
  });

  it("corta la llamada al pasar el tiempo que le queda", async () => {
    const mudo = createServer(() => {});
    await new Promise<void>((listo) => mudo.listen(0, "127.0.0.1", listo));
    const url = `http://127.0.0.1:${(mudo.address() as AddressInfo).port}`;
    const conversacion = crearProveedorGemini({ apiKey: "falsa", urlBase: url }).iniciar(solicitud);
    try {
      await expect(conversacion.enviar(undefined, 200)).rejects.toMatchObject({ tipo: "fallo" });
    } finally {
      mudo.closeAllConnections();
      mudo.close();
    }
  }, 3_000);

  it.each([
    [429, "cuota"],
    [500, "fallo"],
  ])("convierte un %i en error de tipo %s sin reintentar", async (estado, tipo) => {
    respuestas = [[estado, { error: { message: "detalle interno" } }]];
    const conversacion = crearProveedorGemini({
      apiKey: "falsa",
      modelo: "otro",
      urlBase,
    }).iniciar(solicitud);

    await expect(conversacion.enviar()).rejects.toMatchObject({ tipo, estado });
    expect(peticiones).toHaveLength(1);
    expect(peticiones[0].cuerpo.model).toBe("otro");
  });
});
