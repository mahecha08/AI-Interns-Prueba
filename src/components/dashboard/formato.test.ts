import { describe, expect, it } from "vitest";
import {
  formatearCompacto,
  formatearFecha,
  formatearMomento,
  formatearNumero,
} from "./formato.ts";

describe("formatearNumero", () => {
  it("redondea y separa los miles con punto", () => {
    expect(formatearNumero(0)).toBe("0");
    expect(formatearNumero(999.4)).toBe("999");
    expect(formatearNumero(6198472)).toBe("6.198.472");
  });
});

describe("formatearCompacto", () => {
  it("abrevia miles y millones con coma decimal", () => {
    expect(formatearCompacto(0)).toBe("0");
    expect(formatearCompacto(850)).toBe("850");
    expect(formatearCompacto(25_000)).toBe("25 mil");
    expect(formatearCompacto(3_500_000)).toBe("3,5 M");
    expect(formatearCompacto(6_000_000)).toBe("6 M");
  });
});

describe("formatearFecha y formatearMomento", () => {
  it("usa la fecha y hora de Colombia escritas en el texto", () => {
    expect(formatearFecha("2026-02-01")).toBe("dom 1 feb");
    expect(formatearMomento("2026-02-11T23:55:00-05:00")).toBe("mié 11 feb, 23:55");
  });
});
