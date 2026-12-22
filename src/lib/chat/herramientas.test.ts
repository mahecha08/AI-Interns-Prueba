import { describe, expect, it } from "vitest";
import { cargarPuntos } from "../availability/datos.ts";
import type { Punto } from "../availability/tipos.ts";
import { crearEjecutor, DECLARACIONES } from "./herramientas.ts";

const punto = (hora: string, value: number, dia = "01"): Punto => ({
  timestamp: `2026-02-${dia}T${hora}-05:00`,
  value,
});

const ejecutar = crearEjecutor([
  punto("10:00:00", 1_000_000),
  punto("10:00:10", 1_000_000),
  punto("10:05:00", 500_000),
  punto("12:00:00", 800_000, "02"),
]);

describe("crearEjecutor", () => {
  it("resume un rango de fechas", () => {
    expect(ejecutar("resumen_rango", { hasta: "2026-02-01" })).toEqual({
      esError: false,
      resultado: {
        promedio: 833333.33,
        minimo: { valor: 500_000, intervaloDe5MinDesde: "domingo 1 de febrero, 10:05" },
        maximo: { valor: 1_000_000, intervaloDe5MinDesde: "domingo 1 de febrero, 10:00" },
        muestras: 3,
        primerDia: "domingo 1 de febrero",
        ultimoDia: "domingo 1 de febrero",
      },
    });
  });

  it("da el perfil por hora y el promedio por día", () => {
    expect(ejecutar("perfil_por_hora", {}).resultado).toEqual({
      horas: [
        { hora: 10, promedio: 833333.33 },
        { hora: 12, promedio: 800_000 },
      ],
    });
    expect(ejecutar("promedio_por_dia", { desde: "2026-02-02" }).resultado).toEqual({
      dias: [{ fecha: "lunes 2 de febrero", promedio: 800_000, minimo: 800_000, maximo: 800_000 }],
    });
  });

  it("devuelve las mayores caídas y los huecos", () => {
    expect(ejecutar("mayores_caidas", {}).resultado).toMatchObject({
      total: 1,
      caidas: [{ porcentaje: 50 }],
    });
    expect(ejecutar("huecos", { limite: 1, desde: "2026-02-02" }).resultado).toMatchObject({
      totalHuecos: 1,
      huecos: [{ ultimoDatoAntes: "domingo 1 de febrero, 10:05" }],
    });
  });

  it("marca las caídas del cierre nocturno y permite excluirlas", () => {
    const conCierre = crearEjecutor([
      punto("23:55:00", 1_000_000),
      punto("00:00:00", 400_000, "02"),
      punto("00:05:00", 200_000, "02"),
      punto("00:10:00", 160_000, "02"),
    ]);
    expect(conCierre("mayores_caidas", {}).resultado).toMatchObject({
      total: 3,
      caidas: [{ cierreNocturno: true }, { cierreNocturno: true }, { cierreNocturno: false }],
    });
    expect(
      conCierre("mayores_caidas", { excluirCierreNocturno: true, limite: 1 }).resultado,
    ).toMatchObject({ total: 1, caidas: [{ porcentaje: 20, cierreNocturno: false }] });
    expect(conCierre("mayores_caidas", { excluirCierreNocturno: "si" }).esError).toBe(true);
  });

  it("usa el periodo del filtro solo si el modelo no indica fechas", () => {
    const periodo = { desde: "2026-02-02", hasta: "2026-02-02" };
    expect(ejecutar("resumen_rango", {}, periodo).resultado).toMatchObject({ muestras: 1 });
    expect(ejecutar("huecos", {}, periodo).resultado).toEqual(ejecutar("huecos", periodo).resultado);
    // Con una sola fecha explícita no se mezcla con el filtro.
    expect(ejecutar("resumen_rango", { hasta: "2026-02-01" }, periodo).resultado).toMatchObject({
      muestras: 3,
    });
    expect(
      ejecutar("resumen_rango", { desde: "2026-02-01", hasta: "2026-02-02" }, periodo).resultado,
    ).toMatchObject({ muestras: 4 });
  });

  it("ninguna herramienta entrega fechas en formato ISO", () => {
    const real = crearEjecutor(cargarPuntos());
    for (const { nombre } of DECLARACIONES) {
      expect(JSON.stringify(real(nombre, {}).resultado)).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    }
  });

  it.each([{ desde: "2026-03-01" }, { hasta: "2026-01-31" }])(
    "huecos fuera del rango de datos no informa cero huecos: %j",
    (rango) => {
      expect(ejecutar("huecos", rango).resultado).toEqual(
        ejecutar("resumen_rango", rango).resultado,
      );
    },
  );

  it("indica cuando no hay datos en el rango", () => {
    for (const nombre of ["resumen_rango", "perfil_por_hora", "promedio_por_dia", "mayores_caidas"]) {
      expect(ejecutar(nombre, { desde: "2026-03-01" }).resultado).toMatchObject({ sinDatos: true });
    }
  });

  it.each([
    ["borrar_todo", {}],
    ["resumen_rango", { desde: "1 de febrero" }],
    ["resumen_rango", { desde: "2026-02-30" }],
    ["resumen_rango", { desde: "2026-02-03", hasta: "2026-02-01" }],
    ["resumen_rango", { tienda: "x" }],
    ["resumen_rango", "texto"],
    ["mayores_caidas", { limite: 1000 }],
    ["mayores_caidas", { umbral_porcentaje: "10" }],
    ["huecos", { minimo_minutos: 0 }],
  ])("rechaza argumentos no válidos: %s %j", (nombre, argumentos) => {
    const respuesta = ejecutar(nombre, argumentos);
    expect(respuesta.esError).toBe(true);
    expect(respuesta.resultado).toHaveProperty("error");
  });

  it("con los datos reales ningún resultado es grande", () => {
    const real = crearEjecutor(cargarPuntos());
    for (const { nombre } of DECLARACIONES) {
      const respuesta = real(nombre, {});
      expect(respuesta.esError).toBe(false);
      expect(JSON.stringify(respuesta.resultado).length).toBeLessThan(3000);
    }
  });
});
