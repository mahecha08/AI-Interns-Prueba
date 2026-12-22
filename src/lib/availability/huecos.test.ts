import { describe, expect, it } from "vitest";
import { detectarHuecos } from "./huecos.ts";

const punto = (hora: string) => ({
  timestamp: `2026-02-01T${hora}-05:00`,
  value: 0,
});

describe("detectarHuecos", () => {
  it("no marca diferencias de hasta 10 segundos", () => {
    const puntos = [punto("07:00:00"), punto("07:00:10"), punto("07:00:15")];
    expect(detectarHuecos(puntos)).toEqual([]);
  });

  it("marca diferencias mayores a 10 segundos", () => {
    const puntos = [punto("07:00:00"), punto("07:00:11"), punto("08:00:11")];
    expect(detectarHuecos(puntos)).toEqual([
      { desde: puntos[0].timestamp, hasta: puntos[1].timestamp, segundos: 11 },
      { desde: puntos[1].timestamp, hasta: puntos[2].timestamp, segundos: 3600 },
    ]);
  });

  it("devuelve vacío con menos de dos puntos", () => {
    expect(detectarHuecos([])).toEqual([]);
    expect(detectarHuecos([punto("07:00:00")])).toEqual([]);
  });
});
