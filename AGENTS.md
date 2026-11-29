# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a Node/Express POS, Khata credit ledger, and GST invoicing app.

- `server.js`: Express setup, static assets, API mounts, and printable invoice route.
- `routes/`: Product, order, customer, and report HTTP handlers mounted under `/api`.
- `lib/`: Inventory, orders, pricing, coupons, tax, ledger, invoices, reports, dates, and JSON persistence. Keep business rules here and request handling in routers.
- `public/`: Plain HTML, CSS, and browser JavaScript; no frontend build pipeline.
- `config.js`: Shop details, tax slabs, coupons, inventory defaults, and server settings.
- `data/db.json`: Products, customers, orders, settlements, counters, and audit entries.
- `docs/architecture.svg`: Architecture map and numbered order flow. No test directory currently exists.

## Build, Test, and Development Commands

Prefix shell commands with `rtk`, as required by repository instructions; report if it is unavailable.

- `rtk npm install`: Install dependencies declared in `package.json`.
- `rtk npm start`: Run `server.js`; default URL is `http://localhost:3000`. `PORT` overrides the port.
- `rtk npm test`: Currently prints “no test specified” and exits unsuccessfully; it does not run tests.

No build, watch, lint, or formatting scripts are configured.

## Coding Style & Naming Conventions

Match existing JavaScript: two-space indentation, semicolons, single quotes, `var`, and CommonJS `require`/`exports`. Use camelCase functions and variables, and lowercase module filenames such as `inventory.js`. Follow surrounding HTML/CSS conventions; no formatter or linter is configured.

## Testing Guidelines

No testing framework, coverage threshold, or test naming convention is established. For new tests, prefer `test/<module>.test.js` and document the runner. Exercise stock boundaries, duplicate product lines, cancellation, Khata limits and settlements, coupon caps, GST reconciliation, and date filtering. Use isolated fixtures: API writes overwrite the repository database. Include reproduction steps and validation results in the PR.

## Commit & Pull Request Guidelines

History uses short, lowercase descriptive subjects, such as `invoice page for accountant`; no Conventional Commits pattern is established. Keep commits focused. Describe behavior changes, link relevant tickets, list validation performed, and attach screenshots for UI changes. Explain persistence or schema changes explicitly.

## Data & Configuration Cautions

Product records use `id`, `stock`, and `reserved`; saved order lines use `id` and `qty`. `inventory.release()` currently expects `productId` and does not restore physical stock; account for this mismatch when changing cancellation. Review both pricing and invoice calculations for tax changes. Preserve database fixtures and avoid committing customer data or new secrets. The existing admin key is hardcoded; treat changes to export access carefully.
