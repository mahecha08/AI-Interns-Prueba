import { describe, expect, it } from "vitest";
import { parsearCsv } from "./csv.ts";

const fecha = (segundos: string) =>
  `Sun Feb 01 2026 07:00:${segundos} GMT-0500 (hora estándar de Colombia)`;

function csv(valores: string[]): string {
  const fechas = valores.map((_, i) => fecha(String(i * 10).padStart(2, "0")));
  return [
    ["Plot name", "metric (sf_metric)", "Value Prefix", "Value Suffix", ...fechas],
    ["NOW", "synthetic_monitoring_visible_stores", "", "", ...valores],
  ]
    .map((fila) => fila.join(","))
    .join("\n");
}

const puntos = [
  { timestamp: "2026-02-01T07:00:00-05:00", value: 18647 },
  { timestamp: "2026-02-01T07:00:10-05:00", value: 18846 },
];

describe("parsearCsv", () => {
  it("convierte el formato ancho en puntos", () => {
    expect(parsearCsv(csv(["18647", "18846"]))).toEqual(puntos);
  });

  it("acepta BOM, finales CRLF y salto de línea final", () => {
    const contenido = `\uFEFF${csv(["18647", "18846"]).replace("\n", "\r\n")}\r\n`;
    expect(parsearCsv(contenido)).toEqual(puntos);
  });

  it("conserva los ceros", () => {
    expect(parsearCsv(csv(["0"]))).toEqual([
      { timestamp: "2026-02-01T07:00:00-05:00", value: 0 },
    ]);
  });

  it("ignora las celdas vacías sin rellenarlas", () => {
    expect(parsearCsv(csv(["18647", "", " "]))).toEqual([puntos[0]]);
  });

  it.each(["abc", "NaN", "Infinity", "0x1A", "1e3", "12 34"])(
    "rechaza la celda no numérica %j",
    (celda) => {
      expect(() => parsearCsv(csv(["1", celda]))).toThrow(
        `Valor no numérico "${celda}" en 2026-02-01T07:00:10-05:00`,
      );
    },
  );

  it("rechaza un archivo sin fila de valores", () => {
    expect(() => parsearCsv(csv(["1"]).split("\n")[0])).toThrow(
      "se esperaban 2 filas",
    );
  });

  it("rechaza filas con distinta cantidad de columnas", () => {
    expect(() => parsearCsv(`${csv(["1"])},2`)).toThrow("columnas");
  });

  it("rechaza un encabezado desconocido", () => {
    expect(() => parsearCsv("a,b,c,d\n1,2,3,4")).toThrow("Encabezado");
  });
});
