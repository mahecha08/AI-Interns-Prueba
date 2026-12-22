import { describe, expect, it } from "vitest";
import { agruparPorIntervalo, filtrarPorFecha } from "./intervalos.ts";

const punto = (momento: string, value: number) => ({
  timestamp: `${momento}-05:00`,
  value,
});

const intervalo = (momento: string) => ({
  inicio: `${momento}-05:00`,
  minimo: 1,
  maximo: 1,
  suma: 1,
  cantidad: 1,
});

describe("agruparPorIntervalo", () => {
  it("acumula mínimo, máximo, suma y cantidad cada 5 minutos", () => {
    const puntos = [
      punto("2026-02-01T06:11:20", 30),
      punto("2026-02-01T06:14:59", 10),
      punto("2026-02-01T06:15:00", 50),
    ];
    expect(agruparPorIntervalo(puntos)).toEqual([
      { inicio: "2026-02-01T06:10:00-05:00", minimo: 10, maximo: 30, suma: 40, cantidad: 2 },
      { inicio: "2026-02-01T06:15:00-05:00", minimo: 50, maximo: 50, suma: 50, cantidad: 1 },
    ]);
  });

  it("no crea intervalos para los huecos", () => {
    const puntos = [punto("2026-02-01T07:00:00", 1), punto("2026-02-01T09:00:00", 2)];
    expect(agruparPorIntervalo(puntos).map((i) => i.inicio)).toEqual([
      "2026-02-01T07:00:00-05:00",
      "2026-02-01T09:00:00-05:00",
    ]);
  });

  it("conserva la fecha de Colombia cerca de medianoche", () => {
    const [i] = agruparPorIntervalo([punto("2026-02-01T23:59:50", 1)]);
    expect(i.inicio).toBe("2026-02-01T23:55:00-05:00");
  });

  it("acepta otro tamaño y ordena por tiempo", () => {
    const puntos = [punto("2026-02-01T08:30:00", 2), punto("2026-02-01T07:59:00", 1)];
    expect(agruparPorIntervalo(puntos, 60).map((i) => i.inicio)).toEqual([
      "2026-02-01T07:00:00-05:00",
      "2026-02-01T08:00:00-05:00",
    ]);
  });

  it("rechaza tamaños que no reparten el día en partes iguales", () => {
    for (const minutos of [0, -5, 2.5, 7]) {
      expect(() => agruparPorIntervalo([], minutos)).toThrow("Intervalo no válido");
    }
  });
});

describe("filtrarPorFecha", () => {
  const intervalos = [
    intervalo("2026-02-01T23:55:00"),
    intervalo("2026-02-02T00:00:00"),
    intervalo("2026-02-03T12:00:00"),
  ];

  it("incluye ambos extremos", () => {
    expect(filtrarPorFecha(intervalos, "2026-02-02", "2026-02-03")).toEqual(intervalos.slice(1));
    expect(filtrarPorFecha(intervalos, "2026-02-01", "2026-02-01")).toEqual(intervalos.slice(0, 1));
  });

  it("permite omitir cualquiera de los dos límites", () => {
    expect(filtrarPorFecha(intervalos)).toEqual(intervalos);
    expect(filtrarPorFecha(intervalos, "2026-02-03")).toEqual(intervalos.slice(2));
    expect(filtrarPorFecha(intervalos, undefined, "2026-02-01")).toEqual(intervalos.slice(0, 1));
  });
});
