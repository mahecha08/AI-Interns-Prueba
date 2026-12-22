"use client";

import { useMemo, useState } from "react";
import type { Intervalo } from "../lib/availability/tipos.ts";
import { ChatFlotante } from "./chat/ChatFlotante";
import { Dashboard } from "./dashboard/Dashboard";
import { acotarRango, rangoDeDatos, type Rango } from "./dashboard/transformar.ts";

/** Dueño del filtro de fechas, que comparten el dashboard y el chat. */
export function Tablero({ intervalos }: { intervalos: Intervalo[] }) {
  const limites = useMemo(() => rangoDeDatos(intervalos), [intervalos]);
  const [rango, setRango] = useState<Rango>(limites);

  return (
    <>
      <Dashboard intervalos={intervalos} limites={limites} rango={rango} onCambiar={setRango} />
      <ChatFlotante periodo={acotarRango(rango, limites)} />
    </>
  );
}
