# Project architecture

The current version is a Vue 3 frontend prototype. Vite builds a static site, and Vue Router handles public pages, simulated authentication, onboarding, and dashboard routes. Vue workspaces share navigation, tables, charts, accessibility primitives, and presentation tokens.

| Area | Responsibility |
| --- | --- |
| `src/router.ts` | Public and dashboard routing |
| `src/app` | Global design tokens and theme styles |
| `src/components` | Shared UI, dashboard shell, charts, and tables |
| `src/views` | Workspace and public-flow Vue components |
| `src/lib` | Types, seeded data, operations, calculations, and persistence |
| `tests` | Business rules and browser workflows |

The Pinia store starts from deterministic sample businesses. Sales, receipts, waste and expenses feed common calculations. The browser retains previously saved demo records. Forecasts, context signals, environmental estimates and advisor answers use illustrative data and mock service boundaries. All figures are prototype outputs.

Production integration points include an authenticated persistence adapter, authoritative inventory and financial ledgers, verified data ingestion, and model evaluation. See [Frontend architecture](../FRONTEND_ARCHITECTURE.md) and the [implementation checklist](../IMPLEMENTATION_PROGRESS.md) for more detail.
