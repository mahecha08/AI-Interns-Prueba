import { detectarCaidas } from "../availability/caidas.ts";
import { esCierreNocturno } from "../availability/cierre.ts";
import { detectarHuecos } from "../availability/huecos.ts";
import {
  perfilPorHora,
  promedioPorDia,
  resumir,
  type Extremo,
} from "../availability/indicadores.ts";
import { agruparPorIntervalo, filtrarPorFecha } from "../availability/intervalos.ts";
import type { Punto } from "../availability/tipos.ts";
import {
  esFechaReal,
  formatearFechaLarga,
  formatearMomentoLargo,
  type Periodo,
} from "../fechas.ts";
import type { DeclaracionHerramienta } from "./proveedor.ts";

const fecha = (descripcion: string) => ({
  type: "string",
  description: `${descripcion} Formato YYYY-MM-DD, hora de Colombia, inclusive. Opcional: sin desde ni hasta se usa el periodo del filtro del dashboard.`,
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
    "Promedio, mínimo y máximo del rango de fechas. intervaloDe5MinDesde es el inicio del intervalo " +
      "de 5 minutos que contiene el valor, no el instante exacto: di \"en el intervalo de 5 minutos " +
      "que empieza a las...\".",
  ),
  declarar("perfil_por_hora", "Promedio de la métrica para cada hora del día en el rango."),
  declarar("promedio_por_dia", "Promedio, mínimo y máximo de cada día del rango."),
  declarar(
    "mayores_caidas",
    "Mayores caídas porcentuales del promedio entre intervalos consecutivos de 5 minutos. " +
      "cierreNocturno marca las de las 00:00 y 00:05: cierre nocturno con un intervalo incompleto.",
    {
      excluirCierreNocturno: {
        type: "boolean",
        description: "Deja fuera las caídas del cierre nocturno (false por defecto).",
      },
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

export type EjecutorHerramientas = (
  nombre: string,
  argumentos: unknown,
  periodo?: Periodo,
) => RespuestaHerramienta;

class ArgumentoInvalido extends Error {}

type Argumentos = Record<string, unknown>;

function leerFecha(argumentos: Argumentos, clave: string): string | undefined {
  const valor = argumentos[clave];
  if (valor === undefined || valor === null) return undefined;
  if (esFechaReal(valor)) return valor;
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

const extremo = ({ valor, inicio }: Extremo) => ({
  valor,
  intervaloDe5MinDesde: formatearMomentoLargo(inicio),
});

function leerBooleano(argumentos: Argumentos, clave: string): boolean {
  const valor = argumentos[clave];
  if (valor === undefined || valor === null) return false;
  if (typeof valor !== "boolean") {
    throw new ArgumentoInvalido(`"${clave}" debe ser true o false.`);
  }
  return valor;
}

const SIN_DATOS = { sinDatos: true, mensaje: "No hay datos en ese rango de fechas." };

/** Crea el ejecutor de herramientas sobre una serie de puntos ordenada por tiempo. */
export function crearEjecutor(puntos: Punto[]): EjecutorHerramientas {
  const intervalos = agruparPorIntervalo(puntos);
  const todosLosHuecos = detectarHuecos(puntos);

  function calcular(nombre: string, argumentos: Argumentos, periodo?: Periodo): unknown {
    const declaracion = DECLARACIONES.find((d) => d.nombre === nombre);
    if (!declaracion) throw new ArgumentoInvalido("Herramienta desconocida.");

    const permitidos = Object.keys(declaracion.parametros.properties as object);
    if (Object.keys(argumentos).some((clave) => !permitidos.includes(clave))) {
      throw new ArgumentoInvalido(`Solo se admiten los argumentos: ${permitidos.join(", ")}.`);
    }

    let desde = leerFecha(argumentos, "desde");
    let hasta = leerFecha(argumentos, "hasta");
    // El filtro solo aplica sin fechas explícitas: mezclar ambos podría invertir el rango.
    if (!desde && !hasta) ({ desde, hasta } = periodo ?? {});
    if (desde && hasta && desde > hasta) {
      throw new ArgumentoInvalido('"desde" no puede ser posterior a "hasta".');
    }

    if (nombre === "huecos") {
      const limite = leerNumero(argumentos, "limite", { minimo: 1, maximo: 20, entero: true }) ?? 10;
      const minutos = leerNumero(argumentos, "minimo_minutos", { minimo: 1, maximo: 1440 }) ?? 5;
      // Fuera de los datos, "0 huecos" se leería como cobertura completa.
      const primerDia = intervalos[0]?.inicio.slice(0, 10);
      const ultimoDia = intervalos.at(-1)?.inicio.slice(0, 10);
      if (!primerDia || !ultimoDia || (desde && desde > ultimoDia) || (hasta && hasta < primerDia)) {
        return SIN_DATOS;
      }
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
            ultimoDatoAntes: formatearMomentoLargo(h.desde),
            primerDatoDespues: formatearMomentoLargo(h.hasta),
            minutos: redondear(h.segundos / 60),
          })),
      };
    }

    const filtrados = filtrarPorFecha(intervalos, desde, hasta);

    if (nombre === "mayores_caidas") {
      const limite = leerNumero(argumentos, "limite", { minimo: 1, maximo: 10, entero: true }) ?? 5;
      const umbral = leerNumero(argumentos, "umbral_porcentaje", { minimo: 0, maximo: 100 });
      const excluir = leerBooleano(argumentos, "excluirCierreNocturno");
      if (filtrados.length === 0) return SIN_DATOS;
      const caidas = detectarCaidas(filtrados, { umbralPorcentaje: umbral })
        .map((c) => ({ ...c, cierreNocturno: esCierreNocturno(c.hasta) }))
        .filter((c) => !excluir || !c.cierreNocturno);
      return {
        total: caidas.length,
        caidas: caidas.slice(0, limite).map((c) => ({
          desde: formatearMomentoLargo(c.desde),
          hasta: formatearMomentoLargo(c.hasta),
          promedioAnterior: redondear(c.promedioAnterior),
          promedioActual: redondear(c.promedioActual),
          porcentaje: redondear(c.porcentaje),
          cierreNocturno: c.cierreNocturno,
        })),
      };
    }

    if (nombre === "resumen_rango") {
      const resumen = resumir(filtrados);
      if (!resumen) return SIN_DATOS;
      return {
        promedio: redondear(resumen.promedio),
        minimo: extremo(resumen.minimo),
        maximo: extremo(resumen.maximo),
        muestras: resumen.cantidad,
        primerDia: formatearFechaLarga(filtrados[0].inicio.slice(0, 10)),
        ultimoDia: formatearFechaLarga(filtrados.at(-1)!.inicio.slice(0, 10)),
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
      dias: promedioPorDia(filtrados).map((dia) => ({
        ...dia,
        fecha: formatearFechaLarga(dia.fecha),
        promedio: redondear(dia.promedio),
      })),
    };
  }

  return (nombre, argumentos, periodo) => {
    try {
      const objeto = argumentos ?? {};
      if (typeof objeto !== "object" || Array.isArray(objeto)) {
        throw new ArgumentoInvalido("Los argumentos deben ser un objeto.");
      }
      return { resultado: calcular(nombre, objeto as Argumentos, periodo), esError: false };
    } catch (error) {
      // El modelo recibe el motivo para poder corregir la llamada.
      if (error instanceof ArgumentoInvalido) {
        return { resultado: { error: error.message }, esError: true };
      }
      throw error;
    }
  };
}
