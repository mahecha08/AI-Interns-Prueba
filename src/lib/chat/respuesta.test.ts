import { describe, expect, it } from "vitest";
import { DEMASIADAS_PREGUNTAS, leerRespuesta } from "./respuesta.ts";

describe("leerRespuesta", () => {
  it("devuelve la respuesta del asistente", async () => {
    await expect(leerRespuesta(Response.json({ respuesta: "Hola" }))).resolves.toBe("Hola");
  });

  it("avisa de esperar ante un 429 sin JSON (firewall)", async () => {
    const res = new Response("<html>Too Many Requests</html>", { status: 429 });
    await expect(leerRespuesta(res)).rejects.toThrow(DEMASIADAS_PREGUNTAS);
    expect(DEMASIADAS_PREGUNTAS).toMatch(/demasiadas preguntas.*espera un minuto/i);
  });

  it("conserva el mensaje del servidor", async () => {
    const res = Response.json({ error: "Se agotó la cuota." }, { status: 429 });
    await expect(leerRespuesta(res)).rejects.toThrow("Se agotó la cuota.");
  });

  it("usa un mensaje genérico en español si no hay JSON", async () => {
    const res = new Response("Bad gateway", { status: 502 });
    await expect(leerRespuesta(res)).rejects.toThrow("No se pudo conectar");
  });
});
