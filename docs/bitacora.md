# Bitácora del proyecto

Qué se hizo en cada paso, cómo funciona y cómo probarlo.

## Estructura de carpetas

```
src/
  app/            Páginas y rutas de la aplicación web (Next.js)
  components/     Componentes del dashboard y del chat
  lib/
    availability/ Lógica de datos y sus pruebas, sin React
    chat/         Chatbot y herramientas
scripts/          build-dataset.ts: convierte los CSV
data/
  raw/            CSV originales, solo en tu equipo (no se suben)
  availability.json  Datos procesados (se sube; la app lo necesita)
docs/             Decisiones, explicación de datos y bitácora
materiales/       Zip y PDF de la prueba (no se suben)
public/           Archivos estáticos
```

Los archivos de configuración quedan en la raíz porque las herramientas los buscan ahí.

## Pasos hechos

1. **Repositorio.** Se creó en GitHub, privado, con commits en español.
2. **Decisiones técnicas.** Ver `decisiones-tecnicas.md`.
3. **Proyecto base.** Plantilla de Next.js más Vitest. Hubo que subir `@types/node` a la versión 24 porque Vitest lo exige.
4. **Orden por carpetas.** La aplicación pasó a `src/` y los materiales a `materiales/`.
5. **Análisis de los CSV.** Ver `datos.md`.
6. **Script de datos.** Lo escribió el agente `code-writer` y se revisó antes de subirlo.

## Cómo funciona la conversión de datos

`scripts/build-dataset.ts` solo lee y escribe archivos. Las reglas están en `src/lib/availability/`:

| Archivo | Qué hace |
|---|---|
| `tipos.ts` | Define un punto: `timestamp` y `value` |
| `fecha.ts` | Pasa la fecha del encabezado a ISO 8601 (`2026-02-01T06:59:40-05:00`) sin depender de la zona horaria del equipo |
| `csv.ts` | Convierte un CSV ancho en puntos; rechaza formatos y celdas no válidas |
| `unir.ts` | Une los 201 archivos, quita repetidos, falla si hay valores contradictorios y ordena |
| `huecos.ts` | Detecta saltos mayores a 10 segundos |

**Por qué separado así:** las reglas no tocan el disco, así que se prueban con ejemplos pequeños. El dashboard y el chatbot podrán reutilizarlas.

Resultado: 201 archivos, 67.141 puntos, 1.987 duplicados, 0 conflictos y 17 huecos.

## Cómo probarlo

```powershell
npm install
```

Genera los datos (necesita los CSV en `data/raw/`):

```powershell
npm run build:data
```

Corre las pruebas:

```powershell
npm test
```

```powershell
npm run dev
```

En http://localhost:3000 se ven el dashboard y el chat.

## Dashboard y chatbot

7. **Indicadores.** Intervalos de 5 minutos, resumen, perfil por hora, promedio por día y caídas (`src/lib/availability/`).
8. **Dashboard** (`src/components/dashboard/`). El servidor envía solo los intervalos al navegador.
9. **Chatbot** (`src/lib/chat/`). Gemini elige una función, el servidor la calcula y Gemini redacta la respuesta.
10. **Cambio de modelo.** `gemini-3.8-flash` y `gemini-3.6-flash` fallaron en las pruebas reales (error 503 o más de 30 segundos). `gemini-3.5-flash-lite` respondió bien en unos 6 segundos y sus cifras coinciden con el dashboard.
11. **Revisión de seguridad y calidad** (agente `heavy-tasks`). No encontró la clave expuesta. Se corrigió: un plazo total de 50 segundos en el chat (Vercel corta a los 60), la hora de máximos y mínimos (ahora se presenta como intervalo de 5 minutos), la marca de cierre nocturno en las caídas y la respuesta para fechas sin datos. Pendiente en el despliegue: limitar las peticiones a `/api/chat` para que nadie agote la cuota gratuita.
12. **Mejoras del chat.** Ahora es un botón flotante, usa el periodo del filtro del dashboard cuando la pregunta no indica fechas y responde con fechas legibles. Para esto el estado del filtro se movió a `src/components/Tablero.tsx`, que comparten el dashboard y el chat.
