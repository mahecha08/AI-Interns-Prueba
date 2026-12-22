import type { Resumen } from "../../lib/availability/indicadores.ts";
import { formatearMomento, formatearNumero } from "./formato.ts";

export function Tarjetas({ resumen }: { resumen: Resumen }) {
  const tarjetas = [
    { titulo: "Promedio", valor: resumen.promedio, detalle: "Ponderado por muestras" },
    {
      titulo: "Máximo",
      valor: resumen.maximo.valor,
      detalle: `Intervalo de ${formatearMomento(resumen.maximo.inicio)}`,
    },
    {
      titulo: "Mínimo",
      valor: resumen.minimo.valor,
      detalle: `Intervalo de ${formatearMomento(resumen.minimo.inicio)}`,
    },
    { titulo: "Muestras", valor: resumen.cantidad, detalle: "Una cada 10 segundos" },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tarjetas.map(({ titulo, valor, detalle }) => (
        <div key={titulo} className="rounded-xl border border-foreground/10 p-4">
          <dt className="text-sm text-foreground/70">{titulo}</dt>
          <dd className="text-xl font-semibold tabular-nums sm:text-2xl">
            {formatearNumero(valor)}
          </dd>
          <dd className="text-xs text-foreground/60">{detalle}</dd>
        </div>
      ))}
    </dl>
  );
}
