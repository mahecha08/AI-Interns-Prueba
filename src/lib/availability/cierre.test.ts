import { describe, expect, it } from "vitest";
import { esCierreNocturno } from "./cierre.ts";

describe("esCierreNocturno", () => {
  it("marca las caídas en el intervalo de las 00:00 y las 00:05", () => {
    expect(esCierreNocturno("2026-02-02T00:05:00-05:00")).toBe(true);
    expect(esCierreNocturno("2026-02-02T00:00:00-05:00")).toBe(true);
    expect(esCierreNocturno("2026-02-02T00:10:00-05:00")).toBe(false);
    expect(esCierreNocturno("2026-02-02T12:05:00-05:00")).toBe(false);
  });
});
