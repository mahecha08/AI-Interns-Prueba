import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorProveedor, type Proveedor, ResultadoHerramienta, SolicitudConversacion, Turno } from "./proveedor.ts";
import { MAX_ITERACIONES, PLAZO_TOTAL_MS, RESPUESTA_AGOTADA, responder } from "./servicio.ts";

function proveedorFalso(turnos: Turno[]) {
  const enviados: (ResultadoHerramienta[] | undefined)[] = [];
  let solicitud: SolicitudConversacion | undefined;
  const proveedor: Proveedor = {
    iniciar(s) {
      solicitud = s;
      return {
        async enviar(resultados) {
          enviados.push(resultados);
          return turnos[Math.min(enviados.length - 1, turnos.length - 1)];
        },
      };
    },
  };
  return { proveedor, enviados, solicitud: () => solicitud! };
}

const llamada = { id: "1", nombre: "resumen_rango", argumentos: {} };
const entrada = { pregunta: "¿Cuál es el máximo?", historial: [] };

describe("responder", () => {
  it("ejecuta la herramienta pedida y devuelve la respuesta final", async () => {
    const falso = proveedorFalso([
      { texto: "", llamadas: [llamada] },
      { texto: " El máximo es 5. ", llamadas: [] },
    ]);
    const ejecutar = vi.fn(() => ({ resultado: { maximo: 5 }, esError: false }));

    await expect(responder(entrada, falso.proveedor, ejecutar)).resolves.toBe("El máximo es 5.");
    expect(ejecutar).toHaveBeenCalledWith("resumen_rango", {}, undefined);
    expect(falso.enviados[1]).toEqual([
      { id: "1", nombre: "resumen_rango", resultado: { maximo: 5 }, esError: false },
    ]);
    expect(falso.solicitud().instruccion).toContain("no está confirmada");
    expect(falso.solicitud().herramientas).toHaveLength(5);
  });

  it("explica el periodo del filtro y lo pasa a las herramientas", async () => {
    const falso = proveedorFalso([
      { texto: "", llamadas: [llamada] },
      { texto: "listo", llamadas: [] },
    ]);
    const ejecutar = vi.fn(() => ({ resultado: {}, esError: false }));
    const periodo = { desde: "2026-02-02", hasta: "2026-02-03" };

    await responder({ ...entrada, periodo }, falso.proveedor, ejecutar);
    expect(ejecutar).toHaveBeenCalledWith("resumen_rango", {}, periodo);
    const { instruccion } = falso.solicitud();
    expect(instruccion).toContain("del lunes 2 de febrero al martes 3 de febrero");
    expect(instruccion).toContain("todo el periodo");
    expect(instruccion).toContain("no muestres fechas en formato ISO");
  });

  it("se detiene al llegar al máximo de iteraciones", async () => {
    const falso = proveedorFalso([{ texto: "", llamadas: [llamada] }]);
    const ejecutar = vi.fn(() => ({ resultado: {}, esError: false }));

    await expect(responder(entrada, falso.proveedor, ejecutar)).resolves.toBe(RESPUESTA_AGOTADA);
    expect(falso.enviados).toHaveLength(MAX_ITERACIONES);
  });

  it("limita las llamadas ejecutadas en un turno, respondiendo a todas", async () => {
    const llamadas = Array.from({ length: 8 }, (_, i) => ({ ...llamada, id: String(i) }));
    const falso = proveedorFalso([
      { texto: "", llamadas },
      { texto: "listo", llamadas: [] },
    ]);
    const ejecutar = vi.fn(() => ({ resultado: {}, esError: false }));

    await responder(entrada, falso.proveedor, ejecutar);
    expect(ejecutar).toHaveBeenCalledTimes(6);
    expect(falso.enviados[1]).toHaveLength(8);
  });

  describe("plazo total", () => {
    afterEach(() => vi.useRealTimers());

    /** Cada llamada al modelo consume `duracion` ms del reloj falso. */
    function proveedorLento(duracion: number, fallo?: Error) {
      vi.useFakeTimers({ now: 0 });
      const tiempos: (number | undefined)[] = [];
      const proveedor: Proveedor = {
        iniciar: () => ({
          async enviar(_resultados, tiempoMaximoMs) {
            tiempos.push(tiempoMaximoMs);
            vi.advanceTimersByTime(duracion);
            if (fallo) throw fallo;
            return { texto: "", llamadas: [llamada] };
          },
        }),
      };
      return { proveedor, tiempos };
    }
    const ejecutar = () => ({ resultado: {}, esError: false });

    it("pasa a cada llamada el tiempo restante y falla al agotarse", async () => {
      const lento = proveedorLento(20_000);
      await expect(responder(entrada, lento.proveedor, ejecutar)).rejects.toMatchObject({
        tipo: "plazo",
      });
      expect(PLAZO_TOTAL_MS).toBe(50_000);
      expect(lento.tiempos).toEqual([50_000, 30_000, 10_000]);
    });

    it("informa del plazo si la llamada falla por agotarlo", async () => {
      const lento = proveedorLento(50_000, new ErrorProveedor("fallo"));
      await expect(responder(entrada, lento.proveedor, ejecutar)).rejects.toMatchObject({
        tipo: "plazo",
      });
    });

    it("conserva el error de cuota aunque el plazo se haya agotado", async () => {
      const lento = proveedorLento(50_000, new ErrorProveedor("cuota", 429));
      await expect(responder(entrada, lento.proveedor, ejecutar)).rejects.toMatchObject({
        tipo: "cuota",
      });
    });
  });
});
