import { describe, expect, it } from "vitest";
import { validarEntrada } from "./validacion.ts";

describe("validarEntrada", () => {
  it("acepta una pregunta con historial y la recorta", () => {
    const historial = [{ rol: "usuario", texto: "hola", extra: 1 }];
    expect(validarEntrada({ pregunta: " ¿Máximo? ", historial })).toEqual({
      ok: true,
      pregunta: "¿Máximo?",
      historial: [{ rol: "usuario", texto: "hola" }],
    });
  });

  it.each([
    ["sin cuerpo", null],
    ["pregunta vacía", { pregunta: "  " }],
    ["pregunta larga", { pregunta: "a".repeat(501) }],
    ["historial largo", { pregunta: "a", historial: Array(11).fill({ rol: "usuario", texto: "a" }) }],
    ["rol no válido", { pregunta: "a", historial: [{ rol: "system", texto: "a" }] }],
    ["mensaje enorme", { pregunta: "a", historial: [{ rol: "asistente", texto: "a".repeat(4001) }] }],
    ["mensaje nulo", { pregunta: "a", historial: [null] }],
  ])("rechaza %s", (_, cuerpo) => {
    expect(validarEntrada(cuerpo).ok).toBe(false);
  });
});
