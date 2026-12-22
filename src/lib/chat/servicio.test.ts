import { describe, expect, it, vi } from "vitest";
import type { Proveedor, ResultadoHerramienta, SolicitudConversacion, Turno } from "./proveedor.ts";
import { MAX_ITERACIONES, RESPUESTA_AGOTADA, responder } from "./servicio.ts";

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
    expect(ejecutar).toHaveBeenCalledWith("resumen_rango", {});
    expect(falso.enviados[1]).toEqual([
      { id: "1", nombre: "resumen_rango", resultado: { maximo: 5 }, esError: false },
    ]);
    expect(falso.solicitud().instruccion).toContain("no está confirmada");
    expect(falso.solicitud().herramientas).toHaveLength(5);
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
});
