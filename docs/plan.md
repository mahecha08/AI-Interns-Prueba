# Ruta y arquitectura

## Arquitectura

La lógica está en el centro y la web y la IA la usan desde fuera. Las dependencias solo apuntan hacia `lib/availability`.

```
src/
  lib/availability/   Reglas de datos: leer, unir, huecos, indicadores
  lib/chat/
    herramientas.ts   Funciones que el modelo puede llamar (usan availability)
    proveedor.ts      Interfaz de un modelo de IA
    gemini.ts         Implementación con Gemini
    servicio.ts       Bucle: pregunta, herramienta, respuesta
  app/page.tsx        Carga los datos en el servidor
  app/api/chat/       Ruta delgada: valida la entrada y llama al servicio
  components/dashboard/  Tarjetas, gráficos y filtro
  components/chat/       Ventana de conversación
```

**Por qué:** el dashboard y el chatbot calculan con las mismas funciones, así que no pueden dar cifras distintas. Cambiar de proveedor de IA solo toca `gemini.ts`.

## Flujo de datos

- **Dashboard:** el servidor agrupa los 67.141 puntos en intervalos de 5 minutos (mínimo, máximo, suma y cantidad). El navegador filtra por fecha sobre esos intervalos.
- **Chatbot:** el navegador envía la pregunta a `/api/chat`. Gemini pide una herramienta, el servidor la calcula y Gemini redacta la respuesta con ese resultado.

## Fases

| Paso | Qué se construye | Quién | Se prueba con |
|---|---|---|---|
| 1 | Indicadores: resumen, intervalos, perfil por hora, caídas | `code-writer` | `npm test` |
| 2 | Dashboard: métricas, serie de tiempo, perfil por hora, filtro, huecos | `code-writer` | `npm run dev` |
| 3 | Chatbot: herramientas, Gemini, ruta y ventana | `code-writer` | Preguntas en la página |
| 4 | Revisión de seguridad y calidad | `heavy-tasks` | Hallazgos y correcciones |
| 5 | Despliegue en Vercel | Tú, con guía | Enlace público |
| 6 | Presentación | Juntos | Ensayo |

`explore` se usa cuando haya que ubicar algo en el proyecto antes de cambiarlo. Los pasos 2 y 3 pueden ir en paralelo porque tocan archivos distintos.

## Seguridad

- La clave solo existe en `.env.local` y en Vercel. Nunca en el código, el navegador ni los registros.
- `.env.local` está en `.gitignore`.
- La ruta del chat limita el tamaño de la pregunta y del historial, para no agotar la cuota gratuita.
- Los errores que ve el usuario no incluyen detalles internos.
