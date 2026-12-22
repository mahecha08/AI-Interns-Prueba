"use client";

import { useEffect, useRef, useState } from "react";
import type { Periodo } from "../../lib/fechas.ts";
import { Chat } from "./Chat";

export function ChatFlotante({ periodo }: { periodo: Periodo }) {
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  const campo = useRef<HTMLInputElement>(null);

  function cerrar() {
    setAbierto(false);
    boton.current?.focus();
  }

  useEffect(() => {
    if (!abierto) return;
    campo.current?.focus();
    // En el documento: el foco puede estar fuera del panel, que no es modal.
    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") cerrar();
    };
    document.addEventListener("keydown", alPulsar);
    return () => document.removeEventListener("keydown", alPulsar);
  }, [abierto]);

  return (
    <>
      {/* Oculto y no desmontado: así la conversación se conserva al cerrar. */}
      <div
        id="chat-panel"
        role="dialog"
        aria-labelledby="chat-titulo"
        hidden={!abierto}
        className="fixed inset-x-2 top-2 bottom-20 z-50 flex flex-col rounded-lg border border-foreground/15 bg-background shadow-xl sm:top-auto sm:right-4 sm:left-auto sm:h-[36rem] sm:max-h-[calc(100dvh-6rem)] sm:w-[26rem]"
      >
        <Chat periodo={periodo} visible={abierto} campo={campo} onCerrar={cerrar} />
      </div>
      <button
        ref={boton}
        type="button"
        aria-expanded={abierto}
        aria-controls="chat-panel"
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
        className="fixed right-4 bottom-4 z-50 rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background shadow-lg"
      >
        Pregunta sobre los datos
      </button>
    </>
  );
}
