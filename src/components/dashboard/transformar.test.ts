import { describe, expect, it } from "vitest";
import {
  acotarRango,
  esCierreNocturno,
  etiquetaDeTiempo,
  perfilDe24Horas,
  rangoDeDatos,
  serieTemporal,
  ticksDeTiempo,
} from "./transformar.ts";

const intervalo = (momento: string, suma: number, cantidad = 1) => ({
  inicio: `${momento}:00-05:00`,
  minimo: suma / cantidad,
  maximo: suma / cantidad,
  suma,
  cantidad,
});

const ms = (momento: string) => Date.parse(`${momento}:00-05:00`);

describe("rangoDeDatos", () => {
  it("toma la primera y la última fecha", () => {
    expect(
      rangoDeDatos([intervalo("2026-02-01T23:55", 1), intervalo("2026-02-03T00:00", 1)]),
    ).toEqual({ desde: "2026-02-01", hasta: "2026-02-03" });
    expect(rangoDeDatos([])).toEqual({ desde: "", hasta: "" });
  });
});

describe("acotarRango", () => {
  const limites = { desde: "2026-02-01", hasta: "2026-02-11" };

  it("limita las fechas al rango de datos", () => {
    expect(acotarRango({ desde: "2025-01-01", hasta: "2027-01-01" }, limites)).toEqual(limites);
  });

  it("trata un campo vacío como el límite", () => {
    expect(acotarRango({ desde: "", hasta: "" }, limites)).toEqual(limites);
  });

  it("conserva un rango invertido para que se vea como sin datos", () => {
    const invertido = { desde: "2026-02-05", hasta: "2026-02-03" };
    expect(acotarRango(invertido, limites)).toEqual(invertido);
  });
});

describe("serieTemporal", () => {
  it("deja un punto nulo en cada hueco, sin rellenar con ceros", () => {
    const { minutos, puntos } = serieTemporal([
      intervalo("2026-02-01T07:00", 10),
      intervalo("2026-02-01T07:05", 20),
      intervalo("2026-02-01T09:00", 30),
    ]);
    expect(minutos).toBe(5);
    expect(puntos).toEqual([
      { t: ms("2026-02-01T07:00"), valor: 10, aislado: false },
      { t: ms("2026-02-01T07:05"), valor: 20, aislado: false },
      { t: ms("2026-02-01T07:10"), valor: null, aislado: false },
      { t: ms("2026-02-01T09:00"), valor: 30, aislado: true },
    ]);
  });

  it("reagrupa ponderando por muestras cuando hay demasiados puntos", () => {
    const { minutos, puntos } = serieTemporal(
      [
        intervalo("2026-02-01T07:00", 10, 1),
        intervalo("2026-02-01T07:05", 90, 3),
        intervalo("2026-02-01T07:15", 40, 1),
      ],
      2,
    );
    expect(minutos).toBe(15);
    expect(puntos.map(({ t, valor }) => [t, valor])).toEqual([
      [ms("2026-02-01T07:00"), 25],
      [ms("2026-02-01T07:15"), 40],
    ]);
  });

  it("devuelve vacío sin datos", () => {
    expect(serieTemporal([]).puntos).toEqual([]);
  });
});

describe("ticksDeTiempo", () => {
  it("alinea las marcas con la medianoche de Colombia", () => {
    expect(ticksDeTiempo(ms("2026-02-01T06:10"), ms("2026-02-04T12:00"), 4)).toEqual([
      ms("2026-02-02T00:00"),
      ms("2026-02-03T00:00"),
      ms("2026-02-04T00:00"),
    ]);
  });

  it("usa horas en rangos cortos", () => {
    expect(ticksDeTiempo(ms("2026-02-01T06:10"), ms("2026-02-01T18:00"), 4)).toEqual([
      ms("2026-02-01T09:00"),
      ms("2026-02-01T12:00"),
      ms("2026-02-01T15:00"),
      ms("2026-02-01T18:00"),
    ]);
  });
});

describe("etiquetaDeTiempo", () => {
  it("muestra la fecha a medianoche y la hora en el resto, en hora de Colombia", () => {
    expect(etiquetaDeTiempo(ms("2026-02-02T00:00"))).toBe("2 feb");
    expect(etiquetaDeTiempo(ms("2026-02-02T21:00"))).toBe("21:00");
  });
});

describe("perfilDe24Horas", () => {
  it("incluye las 24 horas y deja nulas las que no tienen datos", () => {
    const perfil = perfilDe24Horas([intervalo("2026-02-01T07:00", 10)]);
    expect(perfil).toHaveLength(24);
    expect(perfil[7]).toEqual({ hora: "07", promedio: 10 });
    expect(perfil[3]).toEqual({ hora: "03", promedio: null });
  });
});

describe("esCierreNocturno", () => {
  it("marca las caídas en el intervalo de las 00:00 y las 00:05", () => {
    expect(esCierreNocturno("2026-02-02T00:05:00-05:00")).toBe(true);
    expect(esCierreNocturno("2026-02-02T00:00:00-05:00")).toBe(true);
    expect(esCierreNocturno("2026-02-02T00:10:00-05:00")).toBe(false);
    expect(esCierreNocturno("2026-02-02T12:05:00-05:00")).toBe(false);
  });
});
