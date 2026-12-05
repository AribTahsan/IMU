# Project architecture

The current version is a Next.js App Router frontend prototype. A static build serves the public site, simulated authentication, onboarding, and dashboard routes. React workspaces share navigation, tables, charts, accessibility primitives, and presentation tokens.

| Area | Responsibility |
| --- | --- |
| `src/app` | Route layouts, page entry points, and theme styles |
| `src/components` | Shared UI, dashboard shell, charts, and tables |
| `src/features` | Workspace and public-flow implementations |
| `src/lib` | Types, seeded data, operations, calculations, and persistence |
| `tests` | Business rules and browser workflows |

The client store starts from deterministic sample businesses. Sales, receipts, waste and expenses feed common calculations. Zustand persists demo state locally. Forecasts, context signals, environmental estimates and advisor answers use illustrative data and mock service boundaries. All figures are prototype outputs.

Production integration points include an authenticated persistence adapter, authoritative inventory and financial ledgers, verified data ingestion, and model evaluation. See [Frontend architecture](../FRONTEND_ARCHITECTURE.md) and the [implementation checklist](../IMPLEMENTATION_PROGRESS.md) for more detail.
