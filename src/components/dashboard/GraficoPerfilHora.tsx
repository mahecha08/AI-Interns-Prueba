import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatearCompacto, formatearNumero } from "./formato.ts";
import type { perfilDe24Horas } from "./transformar.ts";

export function GraficoPerfilHora({ perfil }: { perfil: ReturnType<typeof perfilDe24Horas> }) {
  return (
    <figure className="h-64 sm:h-72" aria-label="Promedio por hora del día">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={perfil} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid strokeOpacity={0.15} stroke="currentColor" vertical={false} />
          <XAxis dataKey="hora" tick={{ fontSize: 12, fill: "currentColor" }} />
          <YAxis
            width={52}
            tickFormatter={formatearCompacto}
            tick={{ fontSize: 12, fill: "currentColor" }}
          />
          <Tooltip
            labelFormatter={(hora) => `${hora}:00 a ${hora}:59`}
            formatter={(valor) => [formatearNumero(Number(valor)), "Promedio"]}
            contentStyle={{ background: "var(--background)" }}
            cursor={{ fill: "currentColor", fillOpacity: 0.08 }}
          />
          <Bar dataKey="promedio" fill="#f4511e" isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </figure>
  );
}
