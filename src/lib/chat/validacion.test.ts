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

  it("acepta el periodo del filtro", () => {
    expect(validarEntrada({ pregunta: "a", desde: "2026-02-02", hasta: "2026-02-02" })).toEqual({
      ok: true,
      pregunta: "a",
      historial: [],
      periodo: { desde: "2026-02-02", hasta: "2026-02-02" },
    });
  });

  it.each([
    ["solo desde", { pregunta: "a", desde: "2026-02-01" }],
    ["solo hasta", { pregunta: "a", hasta: "2026-02-01" }],
    ["fecha imposible", { pregunta: "a", desde: "2026-02-30", hasta: "2026-03-01" }],
    ["otro formato", { pregunta: "a", desde: "01/02/2026", hasta: "2026-02-03" }],
    ["fecha no textual", { pregunta: "a", desde: 20260201, hasta: "2026-02-03" }],
    ["desde posterior a hasta", { pregunta: "a", desde: "2026-02-03", hasta: "2026-02-01" }],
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
