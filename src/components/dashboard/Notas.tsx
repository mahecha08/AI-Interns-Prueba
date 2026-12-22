export function Notas() {
  return (
    <aside className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
      <h2 className="font-semibold">Cómo leer estos datos</h2>
      <ul className="mt-1 list-disc space-y-1 pl-5">
        <li>Es una métrica agregada: no hay detalle por tienda ni por ciudad.</li>
        <li>La unidad no está confirmada; no la interpretes como un conteo de tiendas distintas.</li>
        <li>Los huecos son falta de datos, no un valor de cero.</li>
        <li>
          Las caídas cercanas a las 00:05 corresponden al cierre nocturno y a un intervalo
          incompleto.
        </li>
      </ul>
    </aside>
  );
}
