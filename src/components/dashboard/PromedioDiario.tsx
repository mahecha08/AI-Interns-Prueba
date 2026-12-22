import type { ResumenDia } from "../../lib/availability/indicadores.ts";
import { formatearFecha, formatearNumero } from "./formato.ts";

export function PromedioDiario({ dias }: { dias: ResumenDia[] }) {
  const mayor = Math.max(...dias.map((d) => d.promedio));

  return (
    <table className="w-full text-sm">
      <thead className="sr-only">
        <tr>
          <th scope="col">Día</th>
          <th scope="col">Comparación</th>
          <th scope="col">Promedio</th>
        </tr>
      </thead>
      <tbody>
        {dias.map(({ fecha, promedio }) => (
          <tr key={fecha}>
            <th scope="row" className="whitespace-nowrap py-1 pr-3 text-left font-normal">
              {formatearFecha(fecha)}
            </th>
            <td aria-hidden className="w-full">
              <div
                className="h-3 rounded-sm bg-[#f4511e]"
                style={{ width: `${mayor > 0 ? (promedio / mayor) * 100 : 0}%` }}
              />
            </td>
            <td className="pl-3 text-right tabular-nums">{formatearNumero(promedio)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
