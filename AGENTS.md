# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a Node.js/Express POS, inventory, Khata ledger, and GST invoicing app. `server.js` mounts the API routers and serves `public/` (HTML, browser JavaScript, and CSS). Route handlers live in `routes/`; business logic is in `lib/` (pricing, tax, coupons, inventory, orders, ledger, reports, dates, invoice rendering, and JSON storage). `config.js` contains shop, tax, inventory, and coupon settings. `data/db.json` is the application’s current data store. There is no separate test directory. Architecture notes are in `docs/`.

## Build, Test, and Development Commands

- `npm start` runs the server through the package script; `node server.js` is the direct equivalent. The app listens on port 3000 unless `PORT` is set.
- `npm test` is a placeholder that exits with an error; no test framework or build step is configured.
- Dependencies are Express and body-parser. Install dependencies with `npm install` when setting up a local development environment.

## Coding Style & Naming Conventions

Use the existing CommonJS style (`require`, `module.exports`), two-space indentation, single-quoted strings, and semicolons. Keep route-specific request/response handling in `routes/` and reusable business rules in `lib/`. Use lowercase file names such as `gst-reconciliation.js` for new multiword modules; exported functions use camelCase. Preserve the existing API response shapes and round currency calculations to two decimal places.

## Testing Guidelines

There are no automated tests or coverage requirements currently. For changes, manually exercise the affected API and UI paths, including valid and invalid inputs. For pricing changes, compare checkout totals with the printable invoice and GST reconciliation view. Do not treat `npm test` as a passing test suite; it is an explicit placeholder.

## Commit & Pull Request Guidelines

Recent commits use short, lowercase, descriptive summaries (for example, `support hsn gst slabs and coupon maxDiscount caps`). Follow that pattern and focus each commit on one change. Pull requests should explain behavior changes, list manual verification performed, link related issues when available, and include screenshots for visible UI changes.

## Security & Data Notes

Do not commit real credentials or customer data. `config.js` currently contains an admin key and business details; use environment-based secrets for deployments. `data/db.json` is live application state in this architecture: avoid resetting or replacing it casually, and back it up before any manual data operation. Keep validation on the server even when the browser checks inputs.
