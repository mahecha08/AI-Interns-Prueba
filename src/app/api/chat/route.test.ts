import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearProveedorGemini } from "../../../lib/chat/gemini.ts";
import { ErrorProveedor } from "../../../lib/chat/proveedor.ts";
import { POST } from "./route.ts";

vi.mock("../../../lib/chat/gemini.ts", () => ({ crearProveedorGemini: vi.fn() }));

const pedir = (cuerpo: string) =>
  POST(new Request("http://local/api/chat", { method: "POST", body: cuerpo }));
const pregunta = JSON.stringify({ pregunta: "¿Máximo?" });

function proveedorQue(enviar: () => Promise<{ texto: string; llamadas: [] }>) {
  vi.mocked(crearProveedorGemini).mockReturnValue({ iniciar: () => ({ enviar }) });
}

describe("POST /api/chat", () => {
  beforeEach(() => {
    vi.stubEnv("GEMINI_API_KEY", "clave-falsa");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("devuelve la respuesta", async () => {
    proveedorQue(async () => ({ texto: "Hola", llamadas: [] }));
    const res = await pedir(pregunta);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ respuesta: "Hola" });
  });

  it("rechaza entradas no válidas", async () => {
    expect((await pedir("no es json")).status).toBe(400);
    expect((await pedir("{}")).status).toBe(400);
    expect((await pedir("a".repeat(100_001))).status).toBe(413);
  });

  it("acepta el periodo y rechaza uno no válido con 400", async () => {
    proveedorQue(async () => ({ texto: "Hola", llamadas: [] }));
    const con = (desde: string, hasta: string) =>
      pedir(JSON.stringify({ pregunta: "¿Máximo?", desde, hasta }));
    expect((await con("2026-02-01", "2026-02-02")).status).toBe(200);
    expect((await con("2026-02-03", "2026-02-01")).status).toBe(400);
    expect((await con("ayer", "2026-02-01")).status).toBe(400);
  });

  it("avisa si falta la clave", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const res = await pedir(pregunta);
    expect(res.status).toBe(503);
    expect((await res.json()).error).toContain("GEMINI_API_KEY");
  });

  it.each([
    [new ErrorProveedor("cuota", 429), 429, "cuota"],
    [new ErrorProveedor("plazo"), 504, "tardó demasiado"],
    [new Error("secreto clave-falsa"), 500, "No se pudo"],
  ])("traduce los fallos sin detalles internos", async (error, estado, texto) => {
    proveedorQue(async () => {
      throw error;
    });
    const res = await pedir(pregunta);
    expect(res.status).toBe(estado);
    const cuerpo = await res.text();
    expect(cuerpo).toContain(texto);
    expect(cuerpo).not.toContain("clave-falsa");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("clave-falsa");
  });
});
