import { describe, expect, it } from "vitest";
import { describirPeriodo, esFechaReal, formatearFechaLarga, formatearMomentoLargo } from "./fechas.ts";

describe("fechas en español", () => {
  it("escribe la fecha y hora de Colombia que trae el texto", () => {
    expect(formatearFechaLarga("2026-02-01")).toBe("domingo 1 de febrero");
    expect(formatearMomentoLargo("2026-02-06T16:00:00-05:00")).toBe("viernes 6 de febrero, 16:00");
  });

  it("describe un periodo de uno o varios días", () => {
    expect(describirPeriodo({ desde: "2026-02-06", hasta: "2026-02-06" })).toBe(
      "viernes 6 de febrero",
    );
    expect(describirPeriodo({ desde: "2026-02-01", hasta: "2026-02-11" })).toBe(
      "del domingo 1 de febrero al miércoles 11 de febrero",
    );
  });

  it("solo acepta fechas reales en formato YYYY-MM-DD", () => {
    expect(esFechaReal("2026-02-28")).toBe(true);
    for (const valor of ["2026-02-30", "2026-13-01", "1/2/2026", "2026-02-01T00:00", "", 5, null]) {
      expect(esFechaReal(valor)).toBe(false);
    }
  });
});
