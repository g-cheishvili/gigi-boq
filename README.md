# BOQ Management System — ხარჯთაღრიცხვა

A mobile-first, **local-first** web app for creating and managing Bills of Quantities (BOQ)
for construction projects. The entire UI is in **Georgian**. All data lives in the browser —
no backend required.

A user organizes work into **projects**; within each project they build one or more **BOQs**.
A BOQ is a list of **entries** (units of work), and each entry is composed of **components** —
**materials** and **labor/services** — priced into entry subtotals and a live grand total.
A BOQ can be marked **paid** (locking it read-only), exported to **Excel** (one sheet per BOQ),
and opened in a **print-optimized view** for saving as PDF via the browser.

## Tech stack

- **Nx** monorepo (integrated layout) + **Angular 21** standalone, **zoneless** change detection
- **Angular Material** (M3 theming, mobile-first)
- **sql.js** (WebAssembly SQLite) persisted to **IndexedDB** — the in-browser data store
- **ExcelJS** for `.xlsx` export; print-CSS for the printable view
- **esbuild** application builder, **Vitest** unit-test runner, ESLint

## Architecture

Functionality is split into scoped `@boq/*` libraries with clear boundaries. Feature code talks
to the data access layer through **abstract repository interfaces** only; the concrete
implementation reads/writes the in-browser SQLite store and is the intended **swap point for a
future BFF/API** — replacing it requires no feature-code changes.

| Library | Type | Responsibility |
|---|---|---|
| `@boq/projects-feature` | feature | Projects list, project detail + BOQ list, create/edit/delete |
| `@boq/boq-feature` | feature | BOQ create, editor (entries + components, live totals, paid-lock), printable view, export selection |
| `@boq/settings-feature` | feature | Currency selection, read-only unit lists |
| `@boq/projects-data-access` | data-access | `Project` model + `ProjectRepository` (+ SQLite impl) |
| `@boq/boq-data-access` | data-access | `Boq`/`Entry`/`Component` models + `BoqRepository` (+ SQLite impl) |
| `@boq/settings-data-access` | data-access | `Settings` model + `SettingsRepository` (+ SQLite impl) |
| `@boq/storage` | storage | sql.js engine + IndexedDB persistence + schema — the BFF swap point |
| `@boq/export` | util | Multi-BOQ `.xlsx` workbook generation |
| `@boq/ui` | ui | App-bar, confirm dialog, empty-state, money pipe, currency store, payment badge, theme |
| `@boq/i18n` | util | Georgian text resources + unit & currency constants (Appendix A) |

**Dependency rules** (enforced by `@nx/enforce-module-boundaries` via project tags):

- `feature` → `data-access`, `ui`, `util` (never another feature, never `storage` directly)
- `data-access` → `storage`, `util`
- `ui` → `util` only (no data-access/feature)
- `storage` / `util` → `util` only

The thin app (`apps/boq`) only wires routing and global providers (`provideStorage`,
the repository providers, router, animations, zoneless change detection).

## Getting started

```sh
npm install
npx nx serve boq        # dev server at http://localhost:4200
```

```sh
npx nx build boq                 # production build -> dist/apps/boq
npx nx run-many -t lint --all    # lint every project
npx nx graph                     # explore the project graph
```

## Notes

- **Persistence:** the SQLite database is exported and saved to IndexedDB after each change
  (coalesced into a microtask) and on `visibilitychange`/`pagehide`. Data survives reloads and
  browser restarts on the same device.
- **WASM asset:** `sql-wasm-browser.wasm` is served from `apps/boq/public/` and located via the
  `wasmBaseUrl` passed to `provideStorage`.
- **Currency:** a single app-wide setting (GEL / USD / EUR), applied as a label across the app,
  totals, the printable view and Excel exports (no FX conversion).
- **Units of measure:** predefined constants (PRD Appendix A) — metric units for materials;
  metric + time (+ lump-sum) units for labor/services.
