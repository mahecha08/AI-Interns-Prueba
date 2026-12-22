import { describe, expect, it } from "vitest";
import { cargarPuntos } from "./datos.ts";

describe("cargarPuntos", () => {
  it("devuelve todos los puntos del archivo generado, ordenados", () => {
    const puntos = cargarPuntos();
    expect(puntos).toHaveLength(67141);
    expect(puntos[0].timestamp).toBe("2026-02-01T06:11:20-05:00");
    expect(puntos.at(-1)?.timestamp).toBe("2026-02-11T15:00:00-05:00");
  });
});
