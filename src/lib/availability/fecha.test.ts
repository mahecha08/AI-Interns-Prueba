import { afterEach, describe, expect, it, vi } from "vitest";
import { parsearFecha } from "./fecha.ts";

const FECHA = "Sun Feb 01 2026 06:59:40 GMT-0500 (hora estándar de Colombia)";

describe("parsearFecha", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("convierte a ISO 8601 conservando el offset", () => {
    expect(parsearFecha(FECHA)).toBe("2026-02-01T06:59:40-05:00");
  });

  it.each(["UTC", "Asia/Tokyo", "America/New_York"])(
    "no depende de la zona horaria del equipo (%s)",
    (zona) => {
      vi.stubEnv("TZ", zona);
      expect(parsearFecha(FECHA)).toBe("2026-02-01T06:59:40-05:00");
    },
  );

  it("respeta offsets positivos con minutos", () => {
    expect(parsearFecha("Wed Feb 11 2026 15:00:00 GMT+0530")).toBe(
      "2026-02-11T15:00:00+05:30",
    );
  });

  it.each([
    "",
    "2026-02-01 06:59:40",
    "Sun Xyz 01 2026 06:59:40 GMT-0500",
    "Sun Feb 30 2026 06:59:40 GMT-0500",
    "Sun Feb 01 2026 24:00:00 GMT-0500",
  ])("rechaza la fecha inválida %j", (texto) => {
    expect(() => parsearFecha(texto)).toThrow("Fecha no válida");
  });
});
