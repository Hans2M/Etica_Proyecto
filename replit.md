# Ética CIP – Simulador de Ética Profesional para Ingenieros

App web educativa tipo juego orientada a ingenieros, estudiantes y profesionales afines al CIP. Aprende el Reglamento de Ética Profesional del Colegio de Ingenieros del Perú mediante 15 casos reales del ejercicio de la ingeniería. El usuario decide si cada situación es "Sí es falta ética / No es falta / Depende", recibiendo retroalimentación con el artículo del reglamento, la sanción y consecuencias prácticas.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/es-legal run dev` — run the frontend (port 21480)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + Framer Motion + wouter + canvas-confetti
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/casos.ts` — DB schema for casos table
- `artifacts/api-server/src/routes/casos.ts` — all API routes for casos + respuestas
- `artifacts/es-legal/src/` — React frontend
  - `src/pages/` — home, game (/jugar), search (/buscar), stats (/estadisticas)
  - `src/hooks/use-game.tsx` — game state (score, answered IDs, localStorage)

## Architecture decisions

- OpenAPI-first: spec in `lib/api-spec/openapi.yaml` gates codegen for both frontend hooks and backend Zod validators
- `lib/api-zod/src/index.ts` exports only from `./generated/api` (not types/) to avoid duplicate exports conflict
- Casos routes define fixed paths before `/:id` so `/aleatorio`, `/categorias`, `/stats` don't get captured by the param route
- Game state (score, seen case IDs) is persisted in localStorage via `use-game.tsx` hook
- 15 casos CIP de ética profesional cubriendo: Ejercicio Profesional, Ética Profesional, Responsabilidad Técnica, Confidencialidad, Conflicto de Intereses, Integridad Técnica, Responsabilidad Profesional

## Product

- Home page with game intro and live score display
- Game (/jugar): random legal cases, 3-option voting (Legal/Ilegal/Depende), animated feedback with law references and consequences, confetti on correct answers, progress tracking
- Search (/buscar): full-text search across case titles/descriptions, filter by category
- Stats (/estadisticas): totals, breakdown by category and by correct answer type

## User preferences

- Spanish-language app for Peruvian users
- Color palette: Rojo Perú (#C8102E), blanco, acentos dorados

## Gotchas

- Always run `pnpm run typecheck:libs` after schema changes before running API server typecheck
- After OpenAPI spec changes, re-run codegen before using updated types
- `canvas-confetti` is installed in `artifacts/es-legal` (not workspace catalog)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
