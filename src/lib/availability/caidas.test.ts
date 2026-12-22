import { describe, expect, it } from "vitest";
import { detectarCaidas } from "./caidas.ts";

// Dos muestras por intervalo para que el promedio no coincida con la suma.
const intervalo = (hora: string, promedio: number) => ({
  inicio: `2026-02-01T${hora}:00-05:00`,
  minimo: promedio,
  maximo: promedio,
  suma: promedio * 2,
  cantidad: 2,
});

const sinMinimo = { valorMinimo: 0 };

describe("detectarCaidas", () => {
  it("mide la caída del promedio entre intervalos consecutivos", () => {
    const intervalos = [intervalo("07:00", 1000), intervalo("07:05", 750)];
    expect(detectarCaidas(intervalos, sinMinimo)).toEqual([
      {
        desde: intervalos[0].inicio,
        hasta: intervalos[1].inicio,
        promedioAnterior: 1000,
        promedioActual: 750,
        porcentaje: 25,
      },
    ]);
  });

  it("usa un umbral de 10 % inclusivo y configurable", () => {
    const intervalos = [
      intervalo("07:00", 1000),
      intervalo("07:05", 900),
      intervalo("07:10", 819),
      intervalo("07:15", 1000),
    ];
    expect(detectarCaidas(intervalos, sinMinimo).map((c) => c.porcentaje)).toEqual([10]);
    expect(detectarCaidas(intervalos, { ...sinMinimo, umbralPorcentaje: 9 })).toHaveLength(2);
  });

  it("no compara a través de huecos", () => {
    const intervalos = [intervalo("07:00", 1000), intervalo("07:10", 100)];
    expect(detectarCaidas(intervalos, sinMinimo)).toEqual([]);
    expect(detectarCaidas(intervalos, { ...sinMinimo, minutos: 10 })).toHaveLength(1);
  });

  it("ignora por defecto los intervalos previos menores a 100000", () => {
    const bajo = [intervalo("07:00", 99999), intervalo("07:05", 10)];
    const justo = [intervalo("07:00", 100000), intervalo("07:05", 10)];
    expect(detectarCaidas(bajo)).toEqual([]);
    expect(detectarCaidas(justo)).toHaveLength(1);
    expect(detectarCaidas(bajo, { valorMinimo: 500 })).toHaveLength(1);
  });

  it("no divide por cero", () => {
    const intervalos = [intervalo("07:00", 0), intervalo("07:05", 0)];
    expect(detectarCaidas(intervalos, sinMinimo)).toEqual([]);
  });

  it("ordena de mayor a menor y respeta el límite", () => {
    const intervalos = [
      intervalo("07:00", 1000),
      intervalo("07:05", 800),
      intervalo("07:10", 400),
      intervalo("07:15", 280),
    ];
    expect(detectarCaidas(intervalos, sinMinimo).map((c) => c.porcentaje)).toEqual([50, 30, 20]);
    expect(
      detectarCaidas(intervalos, { ...sinMinimo, limite: 2 }).map((c) => c.porcentaje),
    ).toEqual([50, 30]);
    expect(detectarCaidas(intervalos, { ...sinMinimo, limite: 0 })).toEqual([]);
  });
});
