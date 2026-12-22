# AI Interns Prueba: Dashboard de disponibilidad de tiendas

**Sitio desplegado:** https://ai-interns-prueba-gamma.vercel.app/

Aplicación web con dos partes:

1. **Dashboard:** métricas, serie de tiempo, perfil por hora, promedio por día, mayores caídas y filtro por fecha.
2. **Chatbot:** responde preguntas sobre esos datos usando Gemini y funciones que calculan en el servidor.

## Cómo ejecutarlo

```bash
npm install
npm run dev
```

El chat necesita un archivo `.env.local` con una clave gratuita de Google AI Studio:

```
GEMINI_API_KEY=tu_clave
# Opcional; por defecto gemini-3.5-flash-lite
GEMINI_MODEL=
```

El archivo `.env.local` nunca se sube al repositorio.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm test` | Pruebas |
| `npm run lint` | Revisión de código |
| `npm run build` | Compilación de producción |
| `npm run build:data` | Regenera `data/availability.json` desde `data/raw/` |

## Documentación

- [Ruta y arquitectura](docs/plan.md)
- [Decisiones técnicas](docs/decisiones-tecnicas.md)
- [Qué contienen los datos](docs/datos.md)
- [Bitácora](docs/bitacora.md)

## Límites de los datos

Es una métrica agregada del 1 al 11 de febrero de 2026: no hay detalle por tienda, la unidad no está confirmada y hay huecos, sobre todo de madrugada.
