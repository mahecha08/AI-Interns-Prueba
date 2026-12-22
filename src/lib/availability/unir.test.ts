import { describe, expect, it } from "vitest";
import { unirPuntos } from "./unir.ts";

const a = { timestamp: "2026-02-01T07:00:00-05:00", value: 1 };
const b = { timestamp: "2026-02-01T07:00:10-05:00", value: 0 };
const c = { timestamp: "2026-02-02T06:00:00-05:00", value: 3 };

describe("unirPuntos", () => {
  it("une varios archivos y ordena por tiempo", () => {
    const resultado = unirPuntos([
      { nombre: "x.csv", puntos: [c, b] },
      { nombre: "y.csv", puntos: [a] },
    ]);
    expect(resultado).toEqual({ puntos: [a, b, c], duplicados: 0 });
  });

  it("une los duplicados con igual valor y los cuenta", () => {
    const resultado = unirPuntos([
      { nombre: "x.csv", puntos: [a, b] },
      { nombre: "y.csv", puntos: [b] },
      { nombre: "z.csv", puntos: [b] },
    ]);
    expect(resultado).toEqual({ puntos: [a, b], duplicados: 2 });
  });

  it("falla si un instante tiene valores distintos", () => {
    expect(() =>
      unirPuntos([
        { nombre: "x.csv", puntos: [a] },
        { nombre: "y.csv", puntos: [{ ...a, value: 2 }] },
      ]),
    ).toThrow(
      "Conflicto en 2026-02-01T07:00:00-05:00: 1 (x.csv) y 2 (y.csv)",
    );
  });
});
