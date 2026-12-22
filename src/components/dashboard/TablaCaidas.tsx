import type { Caida } from "../../lib/availability/caidas.ts";
import { esCierreNocturno } from "../../lib/availability/cierre.ts";
import { formatearMomento, formatearNumero } from "./formato.ts";

export function TablaCaidas({ caidas }: { caidas: Caida[] }) {
  if (caidas.length === 0) {
    return <p className="text-sm">No hay caídas de 10 % o más en este rango.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-foreground/20 text-right">
            <th scope="col" className="py-2 text-left">Momento</th>
            <th scope="col" className="py-2 pl-2 sm:pl-3">Antes</th>
            <th scope="col" className="py-2 pl-2 sm:pl-3">Después</th>
            <th scope="col" className="py-2 pl-2 sm:pl-3">Caída</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {caidas.map((caida) => (
            <tr key={caida.hasta} className="border-b border-foreground/10 text-right">
              <td className="py-2 text-left">
                {formatearMomento(caida.hasta)}
                {esCierreNocturno(caida.hasta) && (
                  <span className="mt-1 block w-fit whitespace-nowrap rounded bg-amber-500/20 px-1.5 py-0.5 text-xs sm:ml-2 sm:mt-0 sm:inline">
                    cierre nocturno
                  </span>
                )}
              </td>
              <td className="py-2 pl-2 sm:pl-3">{formatearNumero(caida.promedioAnterior)}</td>
              <td className="py-2 pl-2 sm:pl-3">{formatearNumero(caida.promedioActual)}</td>
              <td className="py-2 pl-2 sm:pl-3 font-medium">
                {caida.porcentaje.toFixed(1).replace(".", ",")} %
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
