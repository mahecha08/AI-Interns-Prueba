import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatearCompacto, formatearNumero } from "./formato.ts";
import { etiquetaDeTiempo, momentoDe, ticksDeTiempo, type PuntoSerie } from "./transformar.ts";

export function GraficoSerie({ puntos }: { puntos: PuntoSerie[] }) {
  const ticks = ticksDeTiempo(puntos[0].t, puntos[puntos.length - 1].t);

  return (
    <figure className="h-64 sm:h-80" aria-label="Serie de tiempo de la métrica">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={puntos} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid strokeOpacity={0.15} stroke="currentColor" vertical={false} />
          <XAxis
            dataKey="t"
            type="number"
            domain={["dataMin", "dataMax"]}
            ticks={ticks}
            tickFormatter={etiquetaDeTiempo}
            tick={{ fontSize: 12, fill: "currentColor" }}
            minTickGap={16}
          />
          <YAxis
            width={52}
            tickFormatter={formatearCompacto}
            tick={{ fontSize: 12, fill: "currentColor" }}
          />
          <Tooltip
            labelFormatter={(t) => momentoDe(Number(t))}
            formatter={(valor) => [formatearNumero(Number(valor)), "Promedio"]}
            contentStyle={{ background: "var(--background)" }}
          />
          <Line
            dataKey="valor"
            stroke="#f4511e"
            strokeWidth={1.5}
            connectNulls={false}
            isAnimationActive={false}
            // Un tramo de un solo punto no forma línea, así que se marca.
            dot={({ key, cx, cy, payload }) =>
              payload.aislado ? (
                <circle key={key} cx={cx} cy={cy} r={2} fill="#f4511e" />
              ) : (
                <g key={key} />
              )
            }
          />
        </LineChart>
      </ResponsiveContainer>
    </figure>
  );
}
