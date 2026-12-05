# Frontend architecture

## Route and component structure

Vite builds a static Vue 3 application. Vue Router maps public pages and dashboard workspaces and loads screens on demand. The dashboard shell owns the sidebar, mobile drawer, search, top navigation, and contextual advisor drawer. The workspace components read the active business through Pinia. Reusable panels, metrics, dialogs, tables and charts share semantic style tokens.

## Data and persistence

The seed produces 104 days of sales, operating expenses, discard and resource activity using a deterministic pseudorandom generator and a fixed Dhaka demo date. Green Crust Bakery has 30 products. Three additional business datasets use smaller catalogs. Inventory opens from seeded batch balances. Historical sales and waste are seeded ledgers, and the stock movement view records activity entered during the demo.

The Pinia store reads the versioned localStorage document at startup, including records saved by the previous frontend. Storage failures fall back to in-memory operation. Seed data and mutations remain in a single business-scoped store. The theme preference uses the same browser storage key as the previous frontend. Passwords and payment credentials are excluded from storage.

## Domain behavior

- Checkout validates eligible stock and consumes the earliest usable batches before committing a sale. Tax is recorded separately from revenue. Unit cost is snapshotted on each transaction item.
- Inventory adjustments add or consume batches and record a movement. Waste uses the same update operation and records discarded weight and cost. Receipt updates inventory and the received purchase state.
- Gross profit equals revenue less sold-product cost. Operating profit subtracts operating expenses and recorded discarded stock cost. The cash flow view illustrates movement using a simplified payment-at-sale and payment-at-receipt assumption.
- Environmental estimates multiply resource quantities by documented illustrative factors. The activity ledger displays units, scope, data status and the factor.
- Forecasts use deterministic recent-sales patterns and modeled sample signals. Prediction ranges and accuracy measures are illustrative. The simulator keeps unsold units separate from discarded units and subtracts acquisition cost once in its operating contribution.
- Recommendations retain local status and activity history. Open potential impact groups overlapping actions and counts the largest value once per group.

## Integration points

`src/lib/services.ts` provides pure operational transitions and a typed asynchronous advisor adapter. Future network adapters should preserve the operation inputs and domain invariants while replacing local persistence with an authoritative data source. Business-level permissions, identity, payments, uploads, live integrations and cross-device sync are outside the scope of the current frontend.

## Presentation decisions

A muted green, navy and neutral palette keeps charts and alerts legible. Forecast indigo and warning amber have dedicated semantics. The marketing preview reuses the real chart and intelligence panels. Vue renders the charts as responsive SVG. The dashboard supports keyboard and touch interaction and uses a drawer for small-screen navigation.
