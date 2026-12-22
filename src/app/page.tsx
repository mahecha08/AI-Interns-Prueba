import { Tablero } from "@/components/Tablero";
import { cargarPuntos } from "@/lib/availability/datos";
import { agruparPorIntervalo } from "@/lib/availability/intervalos";

export default function Home() {
  // Al navegador solo llegan los intervalos, nunca los puntos originales.
  const intervalos = agruparPorIntervalo(cargarPuntos());

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-24 sm:px-6 sm:pt-10">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold sm:text-3xl">Disponibilidad de tiendas</h1>
        <p className="text-foreground/70">
          Métrica de monitoreo sintético en intervalos de 5 minutos, hora de Colombia.
        </p>
      </header>
      <Tablero intervalos={intervalos} />
    </main>
  );
}
