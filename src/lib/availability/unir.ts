import type { Punto } from "./tipos.ts";

export interface Fuente {
  /** Se usa para señalar qué archivos se contradicen. */
  nombre: string;
  puntos: Punto[];
}

export interface Union {
  puntos: Punto[];
  duplicados: number;
}

/** Une los puntos de varias fuentes y los ordena por tiempo. */
export function unirPuntos(fuentes: Fuente[]): Union {
  // La clave es el instante, no el texto: dos offsets distintos pueden coincidir.
  const porInstante = new Map<number, { punto: Punto; origen: string }>();
  let duplicados = 0;

  for (const { nombre, puntos } of fuentes) {
    for (const punto of puntos) {
      const instante = Date.parse(punto.timestamp);
      const previo = porInstante.get(instante);

      if (!previo) {
        porInstante.set(instante, { punto, origen: nombre });
      } else if (previo.punto.value === punto.value) {
        duplicados++;
      } else {
        throw new Error(
          `Conflicto en ${punto.timestamp}: ${previo.punto.value} (${previo.origen}) y ${punto.value} (${nombre})`,
        );
      }
    }
  }

  const ordenados = [...porInstante]
    .sort(([a], [b]) => a - b)
    .map(([, { punto }]) => punto);

  return { puntos: ordenados, duplicados };
}
