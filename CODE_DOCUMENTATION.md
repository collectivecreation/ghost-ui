# Code documentation

| Directory | Role |
| --- | --- |
| `src/components/ui/` | Public React components, component styles and inventory |
| `src/lib/` | Shared helpers, chat models and optional runtime adapters |
| `design-system/` | Source tokens and Typeset styles |
| `apps/web/` | TanStack Start and MDX documentation, demos and registry HTTP delivery |
| `packages/ghost-ui/` | Import package entries and build for `@collectivecreation/ghost-ui` |
| `scripts/`, `bin/`, `tests/` | Artifact builders, CLI and regression checks |

The component owners feed three delivery paths. Vite renders the docs and demo compositions around those owners. The registry builder reads `registry.json`, includes declared source and styles, validates dependency closure and stages JSON under `apps/web/public/r/`. The package builder emits ESM, styles and declarations to `packages/ghost-ui/dist/`.

React and Base UI supply rendering and primitive behavior. The individual controls declare their additional runtime dependencies. Vite and TypeScript build and check the repository. Optional AI adapters translate provider data to the library's view contracts. The application supplies model calls, persistence, execution and approvals.

`npm run verify` checks authored files, builds all three delivery paths and runs regressions. `npm run preview` serves the built documentation locally.
