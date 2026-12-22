# AI Interns Prueba: Dashboard de disponibilidad de tiendas

Aplicación web con dos partes:

1. **Dashboard** para explorar el histórico de disponibilidad de tiendas (gráficos, métricas clave y filtros por fecha).
2. **Chatbot semántico** que responde preguntas sobre los datos que muestra el dashboard.

## Arquitectura planeada

- **Aplicación:** Next.js + TypeScript (frontend y rutas de API en un solo proyecto), gráficos con Recharts.
- **Datos:** un script de construcción convierte los 201 archivos CSV en formato ancho en un único JSON normalizado (`timestamp`, `value`), eliminando duplicados y ordenando por tiempo.
- **Chatbot:** API de Claude con tool use. El modelo llama funciones del lado del servidor (por ejemplo `get_stats`, `get_hourly_profile`, `find_drops`, `get_gaps`) sobre el conjunto de datos, en lugar de recibir filas crudas.
- **Despliegue:** Vercel, conectado a este repositorio. La clave de API se configura como variable de entorno del servidor.

## Estado

Fase de planeación. La implementación empieza después del paso de preparación de datos.

## Notas sobre los datos

La fuente es una sola métrica agregada (`synthetic_monitoring_visible_stores`) muestreada cada 10 segundos, sin identificadores por tienda. Cubre del 2026-02-01 al 2026-02-11 (GMT-5), con huecos recurrentes aproximadamente entre las 00:00 y las 06:11.
