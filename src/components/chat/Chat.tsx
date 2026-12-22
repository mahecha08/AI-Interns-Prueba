"use client";

import { useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { leerRespuesta, SIN_CONEXION } from "../../lib/chat/respuesta.ts";
import type { MensajeChat } from "../../lib/chat/proveedor.ts";
import { MAX_HISTORIAL, MAX_MENSAJE, MAX_PREGUNTA } from "../../lib/chat/validacion.ts";
import { describirPeriodo, type Periodo } from "../../lib/fechas.ts";

const EJEMPLOS = [
  "¿Cuál fue el valor máximo y cuándo ocurrió?",
  "¿Cuáles fueron las 3 mayores caídas?",
  "¿A qué hora del día es más alto el promedio?",
  "¿Qué periodos no tienen datos el 8 de febrero?",
];

export function Chat({
  periodo,
  visible,
  campo,
  onCerrar,
}: {
  periodo: Periodo;
  visible: boolean;
  campo: RefObject<HTMLInputElement | null>;
  onCerrar: () => void;
}) {
  const [mensajes, setMensajes] = useState<MensajeChat[]>([]);
  const [pregunta, setPregunta] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lista = useRef<HTMLDivElement>(null);

  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight });
  }, [mensajes, cargando, visible]);

  async function enviar(texto: string) {
    const nueva = texto.trim();
    if (!nueva || cargando) return;

    const historial = mensajes
      .slice(-MAX_HISTORIAL)
      .map(({ rol, texto }) => ({ rol, texto: texto.slice(0, MAX_MENSAJE) }));
    setMensajes([...mensajes, { rol: "usuario", texto: nueva }]);
    setPregunta("");
    setError(null);
    setCargando(true);
    // Los botones de ejemplo se deshabilitan y perderían el foco.
    campo.current?.focus();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pregunta: nueva, historial, ...periodo }),
      });
      const respuesta = await leerRespuesta(res);
      setMensajes((previos) => [...previos, { rol: "asistente", texto: respuesta }]);
    } catch (causa) {
      // La pregunta fallida sale del historial y vuelve a la caja para reintentar.
      setMensajes(mensajes);
      setPregunta(nueva);
      // Solo se muestran los mensajes del servidor; los del navegador no están en español.
      setError((causa instanceof Error && causa.name === "Error" && causa.message) || SIN_CONEXION);
    } finally {
      setCargando(false);
    }
  }

  function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    void enviar(pregunta);
  }

  return (
    <section
      aria-labelledby="chat-titulo"
      className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="chat-titulo" className="text-lg font-semibold">
          Pregunta sobre los datos
        </h2>
        <button
          type="button"
          onClick={onCerrar}
          className="rounded-lg border border-foreground/20 px-3 py-1 text-sm hover:bg-foreground/10"
        >
          Cerrar
        </button>
      </div>
      <p className="text-sm text-foreground/70">
        {periodo.desde > periodo.hasta
          ? "El filtro no es válido: «Desde» es posterior a «Hasta»."
          : `Periodo del filtro: ${describirPeriodo(periodo)}.`}
      </p>

      <ul className="flex flex-wrap gap-2" aria-label="Preguntas de ejemplo">
        {EJEMPLOS.map((ejemplo) => (
          <li key={ejemplo}>
            <button
              type="button"
              disabled={cargando}
              onClick={() => void enviar(ejemplo)}
              className="rounded-full border border-foreground/20 px-3 py-1 text-left text-sm hover:bg-foreground/10 disabled:opacity-50"
            >
              {ejemplo}
            </button>
          </li>
        ))}
      </ul>

      <div
        ref={lista}
        role="log"
        aria-live="polite"
        aria-label="Conversación"
        tabIndex={0}
        className="flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto"
      >
        {mensajes.map((mensaje, indice) => (
          // Texto plano: React lo escapa, nunca se interpreta HTML del modelo.
          <p
            key={indice}
            className={`max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-sm ${
              mensaje.rol === "usuario"
                ? "self-end bg-foreground text-background"
                : "self-start bg-foreground/10"
            }`}
          >
            <span className="sr-only">{mensaje.rol === "usuario" ? "Tú: " : "Asistente: "}</span>
            {mensaje.texto}
          </p>
        ))}
      </div>

      {cargando && (
        <p role="status" className="text-sm opacity-70">
          Consultando los datos…
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <form onSubmit={alEnviar} className="flex gap-2">
        <label htmlFor="chat-pregunta" className="sr-only">
          Tu pregunta
        </label>
        <input
          id="chat-pregunta"
          ref={campo}
          value={pregunta}
          onChange={(evento) => setPregunta(evento.target.value)}
          maxLength={MAX_PREGUNTA}
          placeholder="Escribe tu pregunta"
          autoComplete="off"
          className="min-w-0 flex-1 rounded-lg border border-foreground/20 bg-transparent px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={cargando || !pregunta.trim()}
          className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
        >
          Enviar
        </button>
      </form>
    </section>
  );
}
