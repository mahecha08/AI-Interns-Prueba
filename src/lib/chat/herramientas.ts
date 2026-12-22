import { detectarCaidas } from "../availability/caidas.ts";
import { detectarHuecos } from "../availability/huecos.ts";
import { perfilPorHora, promedioPorDia, resumir } from "../availability/indicadores.ts";
import { agruparPorIntervalo, filtrarPorFecha } from "../availability/intervalos.ts";
import type { Punto } from "../availability/tipos.ts";
import type { DeclaracionHerramienta } from "./proveedor.ts";

const fecha = (descripcion: string) => ({
  type: "string",
  description: `${descripcion} Formato YYYY-MM-DD, hora de Colombia, inclusive. Opcional.`,
});

const RANGO = {
  desde: fecha("Primer día del rango."),
  hasta: fecha("Último día del rango."),
};

function declarar(
  nombre: string,
  descripcion: string,
  extra: Record<string, unknown> = {},
): DeclaracionHerramienta {
  return {
    nombre,
    descripcion,
    parametros: { type: "object", properties: { ...RANGO, ...extra } },
  };
}

export const DECLARACIONES: DeclaracionHerramienta[] = [
  declarar(
    "resumen_rango",
    "Promedio, mínimo y máximo (con el momento en que ocurren) del rango de fechas.",
  ),
  declarar("perfil_por_hora", "Promedio de la métrica para cada hora del día en el rango."),
  declarar("promedio_por_dia", "Promedio, mínimo y máximo de cada día del rango."),
  declarar(
    "mayores_caidas",
    "Mayores caídas porcentuales del promedio entre intervalos consecutivos de 5 minutos.",
    {
      limite: { type: "integer", minimum: 1, maximum: 10, description: "Cuántas (5 por defecto)." },
      umbral_porcentaje: {
        type: "number",
        minimum: 0,
        maximum: 100,
        description: "Caída mínima en porcentaje (10 por defecto).",
      },
    },
  ),
  declarar(
    "huecos",
    "Periodos sin datos, del más largo al más corto. Son falta de datos, no ceros.",
    {
      limite: { type: "integer", minimum: 1, maximum: 20, description: "Cuántos (10 por defecto)." },
      minimo_minutos: {
        type: "number",
        minimum: 1,
        maximum: 1440,
        description: "Duración mínima en minutos (5 por defecto).",
      },
    },
  ),
];

export interface RespuestaHerramienta {
  resultado: unknown;
  esError: boolean;
}

export type EjecutorHerramientas = (nombre: string, argumentos: unknown) => RespuestaHerramienta;

class ArgumentoInvalido extends Error {}

type Argumentos = Record<string, unknown>;

function leerFecha(argumentos: Argumentos, clave: string): string | undefined {
  const valor = argumentos[clave];
  if (valor === undefined || valor === null) return undefined;
  if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const control = new Date(`${valor}T00:00:00Z`);
    // Date desborda fechas imposibles (30 de febrero).
    if (!Number.isNaN(control.getTime()) && control.toISOString().startsWith(valor)) return valor;
  }
  throw new ArgumentoInvalido(`"${clave}" debe ser una fecha real en formato YYYY-MM-DD.`);
}

function leerNumero(
  argumentos: Argumentos,
  clave: string,
  { minimo, maximo, entero = false }: { minimo: number; maximo: number; entero?: boolean },
): number | undefined {
  const valor = argumentos[clave];
  if (valor === undefined || valor === null) return undefined;
  if (
    typeof valor !== "number" ||
    !(valor >= minimo && valor <= maximo) ||
    (entero && !Number.isInteger(valor))
  ) {
    throw new ArgumentoInvalido(
      `"${clave}" debe ser un número${entero ? " entero" : ""} entre ${minimo} y ${maximo}.`,
    );
  }
  return valor;
}

const redondear = (valor: number) => Math.round(valor * 100) / 100;

const SIN_DATOS = { sinDatos: true, mensaje: "No hay datos en ese rango de fechas." };

/** Crea el ejecutor de herramientas sobre una serie de puntos ordenada por tiempo. */
export function crearEjecutor(puntos: Punto[]): EjecutorHerramientas {
  const intervalos = agruparPorIntervalo(puntos);
  const todosLosHuecos = detectarHuecos(puntos);

  function calcular(nombre: string, argumentos: Argumentos): unknown {
    const declaracion = DECLARACIONES.find((d) => d.nombre === nombre);
    if (!declaracion) throw new ArgumentoInvalido("Herramienta desconocida.");

    const permitidos = Object.keys(declaracion.parametros.properties as object);
    if (Object.keys(argumentos).some((clave) => !permitidos.includes(clave))) {
      throw new ArgumentoInvalido(`Solo se admiten los argumentos: ${permitidos.join(", ")}.`);
    }

    const desde = leerFecha(argumentos, "desde");
    const hasta = leerFecha(argumentos, "hasta");
    if (desde && hasta && desde > hasta) {
      throw new ArgumentoInvalido('"desde" no puede ser posterior a "hasta".');
    }

    if (nombre === "huecos") {
      const limite = leerNumero(argumentos, "limite", { minimo: 1, maximo: 20, entero: true }) ?? 10;
      const minutos = leerNumero(argumentos, "minimo_minutos", { minimo: 1, maximo: 1440 }) ?? 5;
      const enRango = todosLosHuecos.filter(
        (hueco) =>
          hueco.segundos >= minutos * 60 &&
          (!desde || hueco.hasta.slice(0, 10) >= desde) &&
          (!hasta || hueco.desde.slice(0, 10) <= hasta),
      );
      return {
        minimoMinutos: minutos,
        totalHuecos: enRango.length,
        minutosSinDatos: redondear(enRango.reduce((total, h) => total + h.segundos, 0) / 60),
        huecos: [...enRango]
          .sort((a, b) => b.segundos - a.segundos)
          .slice(0, limite)
          .map((h) => ({
            ultimoDatoAntes: h.desde,
            primerDatoDespues: h.hasta,
            minutos: redondear(h.segundos / 60),
          })),
      };
    }

    const filtrados = filtrarPorFecha(intervalos, desde, hasta);

    if (nombre === "mayores_caidas") {
      const limite = leerNumero(argumentos, "limite", { minimo: 1, maximo: 10, entero: true }) ?? 5;
      const umbral = leerNumero(argumentos, "umbral_porcentaje", { minimo: 0, maximo: 100 });
      if (filtrados.length === 0) return SIN_DATOS;
      const caidas = detectarCaidas(filtrados, { umbralPorcentaje: umbral });
      return {
        total: caidas.length,
        caidas: caidas.slice(0, limite).map((c) => ({
          desde: c.desde,
          hasta: c.hasta,
          promedioAnterior: redondear(c.promedioAnterior),
          promedioActual: redondear(c.promedioActual),
          porcentaje: redondear(c.porcentaje),
        })),
      };
    }

    if (nombre === "resumen_rango") {
      const resumen = resumir(filtrados);
      if (!resumen) return SIN_DATOS;
      return {
        promedio: redondear(resumen.promedio),
        minimo: resumen.minimo,
        maximo: resumen.maximo,
        muestras: resumen.cantidad,
        primerDia: filtrados[0].inicio.slice(0, 10),
        ultimoDia: filtrados.at(-1)!.inicio.slice(0, 10),
      };
    }

    if (filtrados.length === 0) return SIN_DATOS;

    if (nombre === "perfil_por_hora") {
      return {
        horas: perfilPorHora(filtrados).map(({ hora, promedio }) => ({
          hora,
          promedio: redondear(promedio),
        })),
      };
    }

    return {
      dias: promedioPorDia(filtrados).map((dia) => ({ ...dia, promedio: redondear(dia.promedio) })),
    };
  }

  return (nombre, argumentos) => {
    try {
      const objeto = argumentos ?? {};
      if (typeof objeto !== "object" || Array.isArray(objeto)) {
        throw new ArgumentoInvalido("Los argumentos deben ser un objeto.");
      }
      return { resultado: calcular(nombre, objeto as Argumentos), esError: false };
    } catch (error) {
      // El modelo recibe el motivo para poder corregir la llamada.
      if (error instanceof ArgumentoInvalido) {
        return { resultado: { error: error.message }, esError: true };
      }
      throw error;
    }
  };
}
