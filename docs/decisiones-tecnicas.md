# Decisiones técnicas

Este documento explica qué tecnologías usamos, por qué y qué alternativas descartamos. Se actualiza en cada fase del proyecto.

## Contexto

- **Prueba:** dashboard de disponibilidad de tiendas y un chatbot que responde preguntas sobre sus datos.
- **Datos:** 201 archivos CSV en formato ancho, con una sola métrica agregada (`synthetic_monitoring_visible_stores`) muestreada cada 10 segundos, del 1 al 11 de febrero de 2026 (GMT-5).
- **Tiempo:** 2 horas, trabajo individual.
- **Restricción de costo:** todo el proyecto debe funcionar sin pagar. Por eso no usamos la API de pago de Anthropic.

## 1. Next.js + TypeScript

**Qué es:** Next.js es un framework de React que incluye renderizado en servidor, rutas de API y despliegue. TypeScript agrega tipos a JavaScript.

**Por qué:**
- Un solo proyecto para la interfaz, las rutas de API y el chatbot. Hay un repositorio y un despliegue.
- Vercel despliega Next.js sin configuración adicional.
- TypeScript detecta errores en la forma de los datos y de las respuestas del modelo antes de ejecutar la app.

**Alternativas descartadas:**
- *Python + Streamlit:* arranca rápido para dashboards, pero el chatbot y el despliegue en Vercel son menos directos, y la prueba pide una aplicación web.
- *Vite + React con un backend aparte:* obliga a dos despliegues y a coordinar dos proyectos.

## 2. Recharts

**Qué es:** biblioteca de gráficos declarativos para React.

**Por qué:** cada gráfico es un componente de React, así que se integra con los filtros de estado sin código de manipulación del DOM. Basta para series de tiempo y barras.

## 3. Vitest

**Qué es:** herramienta de pruebas compatible con TypeScript.

**Por qué:** las pruebas corren rápido y no requieren configuración adicional. Las usamos para la lógica de datos, que es la parte donde un error cambia los números que muestra el dashboard.

## 4. Datos: JSON procesado, no CSV en tiempo de ejecución

**Decisión:** un script de construcción convierte los CSV en un único `data/availability.json` con filas `timestamp` y `value`.

**Por qué:**
- Unos 67 mil puntos caben en memoria del servidor.
- El script es reproducible y tiene pruebas de conteo y de duplicados.
- Los CSV crudos no se suben al repositorio.

## 5. Chatbot con herramientas, no con todos los datos en el prompt

**Decisión:** el modelo llama a funciones (`resumen_rango`, `perfil_por_hora`, `promedio_por_dia`, `mayores_caidas` y `huecos`) que calculan sobre el JSON en el servidor.

**Por qué:**
- Un modelo no calcula con fiabilidad sobre 67 mil números que van en el texto. Las funciones sí.
- Las respuestas se pueden verificar, porque cada cifra sale de un cálculo.
- El contexto es pequeño, así que cuesta menos.

**Tradeoff:** hay más código, porque cada herramienta necesita definición, validación y pruebas.

## 6. Proveedor de IA: Gemini API (nivel gratuito)

**Decisión:** usamos la API de Gemini de Google con su nivel gratuito, mediante una interfaz propia (`src/lib/chat/provider.ts`). El resto del código no conoce al proveedor, así que cambiarlo es cuestión de una implementación nueva.

**Por qué:**
- La documentación oficial de facturación indica que las cuentas nuevas empiezan en el nivel gratuito. Para pasar al nivel de pago sí hay que vincular facturación y prepagar. No pide tarjeta para empezar.
- La documentación oficial de Gemini describe llamadas a funciones (*function calling*), que es lo que necesita la decisión 5.

**Alternativas descartadas:**
- *API de Claude de Anthropic:* requiere saldo prepagado. Dejamos la interfaz lista por si después se puede pagar.
- *Groq:* tiene nivel gratuito, pero las fuentes consultadas dan límites contradictorios y algunos modelos gratuitos ya se retiraron. Es menos estable para una entrega.

**Modelo:** `gemini-3.5-flash-lite` (configurable con `GEMINI_MODEL`). Los modelos `3.8-flash` y `3.6-flash` fallaron en las pruebas reales. En el nivel gratuito, Google usa el contenido para mejorar sus productos.

**Clave:** `GEMINI_API_KEY`, que se obtiene en Google AI Studio con una cuenta de Google.

## 7. Clave de API solo en el servidor

**Decisión:** la clave vive en `.env.local` en tu equipo y en las variables de entorno de Vercel en producción.

**Por qué:** cualquier valor que llegue al navegador es público. Next.js solo expone al cliente las variables con prefijo `NEXT_PUBLIC_`, así que la clave no lleva ese prefijo.

**Regla:** `.env.local` está en `.gitignore` y nunca se sube al repositorio. Si una clave se comparte en un chat o en un commit, se revoca y se crea otra.

## 8. Despliegue en Vercel desde GitHub

**Decisión:** Vercel observa la rama `main` del repositorio y despliega cada push.

**Por qué:** no mantenemos un servidor propio, el despliegue es automático y el plan gratuito basta para la prueba.

## 9. Arquitectura por capas

- `src/lib/availability/`: lógica pura de datos (cargar, limpiar, agregar, detectar caídas y huecos). No depende de React ni de la API.
- `src/app/`: páginas y componentes que muestran los datos.
- `src/app/api/chat/`: ruta delgada que valida la entrada y llama al servicio del chatbot.
- `src/lib/chat/`: definición de herramientas, interfaz del proveedor y bucle de llamadas al modelo.

**Por qué:** la lógica pura se prueba sin levantar la app, y cada cambio queda localizado en una capa.

## 10. Flujo de trabajo

- Commits pequeños en español, con prefijos de Conventional Commits (`feat`, `fix`, `docs`, `chore`).
- Agentes: `explore` (Haiku, solo lectura) para mapear el proyecto, `code-writer` (Sonnet) para implementar cambios acotados y `heavy-tasks` (Opus) para problemas difíciles.

**Por qué:** la historia de commits muestra cómo se construyó el proyecto, y cada cambio se puede revisar por separado.

## Limitaciones de los datos

- Los datos son una métrica agregada, no el estado online/offline de cada tienda. No hay identificadores de tienda.
- La unidad de la métrica no está confirmada. Los valores llegan a 6.198.472.
- Hay huecos recurrentes entre aproximadamente las 00:00 y las 06:11. Son ausencia de datos, no cero tiendas.
- Hay 1.987 puntos repetidos entre archivos, sin valores contradictorios.
