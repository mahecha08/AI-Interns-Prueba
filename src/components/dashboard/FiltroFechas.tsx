import type { Rango } from "./transformar.ts";

export function FiltroFechas({
  rango,
  limites,
  onCambiar,
  onConfirmar,
  onRestablecer,
}: {
  rango: Rango;
  limites: Rango;
  onCambiar: (rango: Rango) => void;
  onConfirmar: () => void;
  onRestablecer: () => void;
}) {
  const campo = (clave: keyof Rango, etiqueta: string) => (
    <label className="flex flex-1 flex-col gap-1 text-sm font-medium sm:flex-none">
      {etiqueta}
      <input
        type="date"
        value={rango[clave]}
        min={limites.desde}
        max={limites.hasta}
        onChange={(e) => onCambiar({ ...rango, [clave]: e.target.value })}
        onBlur={onConfirmar}
        className="rounded-lg border border-foreground/20 bg-background px-3 py-2 font-normal"
      />
    </label>
  );

  return (
    <div role="group" aria-label="Filtro por fecha" className="flex flex-wrap items-end gap-3">
      {campo("desde", "Desde")}
      {campo("hasta", "Hasta")}
      <button
        type="button"
        onClick={onRestablecer}
        className="w-full rounded-lg border border-foreground/20 px-4 py-2 text-sm font-medium hover:bg-foreground/5 sm:w-auto"
      >
        Restablecer
      </button>
    </div>
  );
}
