# IMU

**Smart Business. Less Waste. Lower Emissions.**

IMU is an interactive frontend prototype for small food and retail businesses in Bangladesh, including bakeries, grocers, restaurants, cafés, and food carts. It addresses disconnected business records, difficulty planning stock and demand, and limited visibility into the financial cost of waste. It connects sales, inventory, operating expenses, demand, waste and environmental estimates in a single browser workspace using simulated records and frontend-only business logic.

## Run locally

Use Node.js 24 and npm to match the CI environment.

```sh
npm ci
npm run dev
```

Open [the local development site](http://localhost:3000) and choose **Explore live demo**, or open [the Command Center](http://localhost:3000/dashboard) directly. No account, API key or configuration file is required. The default business is Green Crust Bakery in Dhanmondi, Dhaka. The business selector also offers a grocery store, restaurant and food cart.

## Verify and build

```sh
npm run typecheck
npm run lint
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Playwright uses installed Microsoft Edge on Windows when available. Set `IMU_BROWSER_PATH` to point to another Chromium-based executable if needed. Vite writes the static frontend to `dist/`. Run `npm start` to preview the build. Configure static hosting to serve `index.html` for browser routes such as `/dashboard/reports` so direct links and refreshes work.

## What you can try

- **Run the business.** Make a POS sale, receive a purchase order, adjust a batch, enter an expense, or record waste. Related workspaces read the resulting records immediately.
- **Plan operations.** Filter demand forecasts, read modeled local signals, explore the sales heatmap, review recommendations, and compare saved production scenarios.
- **Explore impact.** Trace recorded food waste and resource activity through the environmental factor ledger and review simulated discount opportunities.
- **Review and export.** Generate reports, export CSVs, print reports and receipts, and use the notifications and integration previews.
- **Navigate the demo.** Use the Command Center, Ctrl/⌘+K search, contextual advisor drawer, date and business filters, dark mode, Bengali navigation, and mobile navigation.
- **Explore the public and management surfaces.** Use the landing page, simulated authentication, eight-step onboarding, settings, subscription preview, community data, surplus listings and the separate `/admin` preview.

## Stack and structure

The Vue frontend of MVEN uses Vue 3 single-file components, Vite, strict TypeScript, Vue Router, Pinia, CSS, Lucide, Zod, and date-fns. Vitest covers calculations and domain transactions. Playwright covers the browser demo. All application data and operations remain in the browser.

| Path | Responsibility |
| --- | --- |
| `src/router.ts` | Public pages and dashboard route definitions |
| `src/app` | Global styles and design tokens |
| `src/components` | Shell, shared Vue UI, chart primitives and data tables |
| `src/views` | Product workspaces and public flows |
| `src/lib` | Demo types, seed, formatting, calculations, services and persistence |
| `tests` | Calculation, state-transition and browser tests |

## Known limitations

All businesses and activity records are synthetic. The demo clock is fixed at December 5, 2026 in Asia/Dhaka. Forecasts, recommendations, environmental factors, local context and future feature panels are illustrative. English covers the full UI. Bengali currently covers the main navigation and selected Command Center labels, dates and figures.

CSV file inputs preview file contents. They do not ingest rows. The branch selector is a shared-data view. Onboarding records product and import choices as preferences. Billing, integrations, roles, administration and ecosystem interactions are simulations or previews. Browser storage is local to this installation.

## Development status and roadmap

The current milestone is the v0.1.0 frontend prototype. Next, define business ownership and API contracts for sales and stock movements. The typed service boundary and domain calculations provide starting points for later adapters, authentication, API-backed persistence, and production data integrations. The [development roadmap](docs/DEVELOPMENT_ROADMAP.md) covers milestones through the production MVP.

See [Frontend architecture](FRONTEND_ARCHITECTURE.md), [Demo guide](DEMO_GUIDE.md), and [Implementation progress](IMPLEMENTATION_PROGRESS.md).
