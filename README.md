# AI Interns Prueba: Store Availability Dashboard

A web app with two parts:

1. **Dashboard** to explore the historical store-availability data (charts, key metrics, date filters).
2. **Semantic chatbot** that answers questions about the data shown in the dashboard.

## Planned architecture

- **App:** Next.js + TypeScript (frontend and API routes in one project), charts with Recharts.
- **Data:** a build script converts the 201 wide-format CSV files into one normalized JSON (`timestamp`, `value`), removing duplicates and sorting by time.
- **Chatbot:** Claude API with tool use. The model calls server-side functions (for example `get_stats`, `get_hourly_profile`, `find_drops`, `get_gaps`) over the dataset instead of receiving raw rows.
- **Deployment:** Vercel, connected to this repository. The API key is set as a server-side environment variable.

## Status

Planning phase. Implementation starts after the data preparation step.

## Data notes

The source data is a single aggregate metric (`synthetic_monitoring_visible_stores`) sampled every 10 seconds, with no per-store identifiers. It covers 2026-02-01 to 2026-02-11 (GMT-5), with recurring gaps between roughly 00:00 and 06:11.
