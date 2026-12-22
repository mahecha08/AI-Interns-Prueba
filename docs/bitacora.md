# Bitácora del proyecto

Qué se hizo en cada paso y cómo probarlo.

## Estructura de carpetas

```
src/
  app/            Páginas y rutas de la aplicación web (Next.js)
  components/     Componentes del dashboard y del chat (pendiente)
  lib/
    availability/ Lógica de datos, sin React (pendiente)
    chat/         Chatbot y herramientas (pendiente)
scripts/          Script que convierte los CSV (pendiente)
data/
  raw/            CSV originales, solo en tu equipo (no se suben)
  availability.json  Datos procesados (pendiente)
docs/             Decisiones, explicación de datos y bitácora
materiales/       Zip y PDF de la prueba (no se suben)
public/           Archivos estáticos
```

Los archivos de configuración (`package.json`, `tsconfig.json`, `next.config.ts`, etc.) quedan en la raíz porque las herramientas los buscan ahí.

## Pasos hechos

1. **Repositorio.** Se creó en GitHub, privado, con commits en español.
2. **Decisiones técnicas.** Next.js + TypeScript, Recharts, Vitest y Gemini (gratuito). Ver `decisiones-tecnicas.md`.
3. **Proyecto base.** Se generó con la plantilla de Next.js y se agregó Vitest. Hubo que subir `@types/node` a la versión 24 porque Vitest lo exige.
4. **Orden por carpetas.** La aplicación pasó a `src/` y los materiales a `materiales/`.
5. **Análisis de los CSV.** Ver `datos.md`.

## Cómo probarlo

Desde la carpeta del proyecto:

```powershell
npm install
```

```powershell
npm run dev
```

Abre http://localhost:3000. Por ahora verás la página de ejemplo de Next.js, porque el dashboard aún no existe.

Otras comprobaciones:

```powershell
npm run lint
```

```powershell
npm test
```

```powershell
npm run build
```
