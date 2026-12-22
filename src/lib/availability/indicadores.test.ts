import { describe, expect, it } from "vitest";
import { perfilPorHora, promedioPorDia, resumir } from "./indicadores.ts";

const intervalo = (
  momento: string,
  minimo: number,
  maximo: number,
  suma: number,
  cantidad: number,
) => ({ inicio: `${momento}-05:00`, minimo, maximo, suma, cantidad });

const intervalos = [
  intervalo("2026-02-01T07:00:00", 10, 10, 10, 1),
  intervalo("2026-02-01T08:00:00", 20, 50, 90, 3),
  intervalo("2026-02-02T07:00:00", 10, 50, 180, 6),
];

describe("resumir", () => {
  it("pondera por cantidad y ubica el primer mínimo y máximo", () => {
    expect(resumir(intervalos)).toEqual({
      promedio: 28,
      minimo: { valor: 10, inicio: "2026-02-01T07:00:00-05:00" },
      maximo: { valor: 50, inicio: "2026-02-01T08:00:00-05:00" },
      cantidad: 10,
    });
  });

  it("devuelve null sin datos", () => {
    expect(resumir([])).toBeNull();
  });
});

describe("perfilPorHora", () => {
  it("pondera cada hora entre días y omite las horas sin datos", () => {
    expect(perfilPorHora([...intervalos].reverse())).toEqual([
      { hora: 7, promedio: 190 / 7, cantidad: 7 },
      { hora: 8, promedio: 30, cantidad: 3 },
    ]);
  });

  it("devuelve vacío sin datos", () => {
    expect(perfilPorHora([])).toEqual([]);
  });
});

describe("promedioPorDia", () => {
  it("calcula promedio, mínimo y máximo por fecha, en orden", () => {
    expect(promedioPorDia([...intervalos].reverse())).toEqual([
      { fecha: "2026-02-01", promedio: 25, minimo: 10, maximo: 50 },
      { fecha: "2026-02-02", promedio: 30, minimo: 10, maximo: 50 },
    ]);
  });

  it("devuelve vacío sin datos", () => {
    expect(promedioPorDia([])).toEqual([]);
  });
});
