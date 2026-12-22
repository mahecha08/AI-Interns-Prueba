"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { detectarCaidas } from "../../lib/availability/caidas.ts";
import { promedioPorDia, resumir } from "../../lib/availability/indicadores.ts";
import { filtrarPorFecha } from "../../lib/availability/intervalos.ts";
import type { Intervalo } from "../../lib/availability/tipos.ts";
import { FiltroFechas } from "./FiltroFechas";
import { Notas } from "./Notas";
import { Panel } from "./Panel";
import { PromedioDiario } from "./PromedioDiario";
import { TablaCaidas } from "./TablaCaidas";
import { Tarjetas } from "./Tarjetas";
import {
  acotarRango,
  perfilDe24Horas,
  rangoDeDatos,
  serieTemporal,
  type Rango,
} from "./transformar.ts";

// Recharts usa Math.random() al renderizar y eso rompe el prerenderizado: solo en el navegador.
const cargando = () => <div className="h-64 sm:h-72" />;
const GraficoSerie = dynamic(() => import("./GraficoSerie").then((m) => m.GraficoSerie), {
  ssr: false,
  loading: cargando,
});
const GraficoPerfilHora = dynamic(
  () => import("./GraficoPerfilHora").then((m) => m.GraficoPerfilHora),
  { ssr: false, loading: cargando },
);

export function Dashboard({ intervalos }: { intervalos: Intervalo[] }) {
  const limites = useMemo(() => rangoDeDatos(intervalos), [intervalos]);
  const [rango, setRango] = useState<Rango>(limites);

  const vista = useMemo(() => {
    const { desde, hasta } = acotarRango(rango, limites);
    const filtrados = filtrarPorFecha(intervalos, desde, hasta);
    const resumen = resumir(filtrados);
    if (!resumen) return null;
    return {
      resumen,
      serie: serieTemporal(filtrados),
      perfil: perfilDe24Horas(filtrados),
      dias: promedioPorDia(filtrados),
      caidas: detectarCaidas(filtrados, { limite: 10 }),
    };
  }, [intervalos, limites, rango]);

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <FiltroFechas
        rango={rango}
        limites={limites}
        onCambiar={setRango}
        // Al salir del campo se muestra el valor realmente aplicado.
        onConfirmar={() => setRango((actual) => acotarRango(actual, limites))}
        onRestablecer={() => setRango(limites)}
      />
      <Notas />
      {vista ? (
        <>
          <Tarjetas resumen={vista.resumen} />
          <Panel
            titulo="Evolución en el tiempo"
            descripcion={`Promedio cada ${vista.serie.minutos} minutos. Los cortes de la línea son periodos sin datos.`}
          >
            <GraficoSerie puntos={vista.serie.puntos} />
          </Panel>
          <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
            <Panel titulo="Perfil por hora" descripcion="Promedio de cada hora del día (Colombia).">
              <GraficoPerfilHora perfil={vista.perfil} />
            </Panel>
            <Panel titulo="Promedio por día" descripcion="Algunos días tienen datos parciales.">
              <PromedioDiario dias={vista.dias} />
            </Panel>
          </div>
          <Panel
            titulo="10 mayores caídas"
            descripcion="Bajadas del promedio de 10 % o más entre intervalos consecutivos de 5 minutos."
          >
            <TablaCaidas caidas={vista.caidas} />
          </Panel>
        </>
      ) : (
        <p role="status" className="rounded-xl border border-dashed border-foreground/20 p-10 text-center">
          No hay datos para el rango seleccionado. Revisa que «Desde» no sea posterior a «Hasta» o
          restablece el filtro.
        </p>
      )}
    </div>
  );
}
