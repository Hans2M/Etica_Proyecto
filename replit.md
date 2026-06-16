# Ética CIP – Simulador de Ética Profesional para Ingenieros

App web educativa tipo juego orientada a ingenieros, estudiantes y profesionales afines al CIP. Aprende el Reglamento de Ética Profesional del Colegio de Ingenieros del Perú mediante casos reales del ejercicio de la ingeniería. El usuario decide si cada situación es "Sí es falta ética / No es falta / Depende", recibiendo retroalimentación con el artículo del reglamento, la sanción y consecuencias prácticas.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/es-legal run dev` — run the frontend (port 21480)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL`, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + Framer Motion + wouter + canvas-confetti
- API: Express 5 + express-session + connect-pg-simple + bcryptjs
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth)
- `lib/db/src/schema/casos.ts` — DB schema for casos table
- `lib/db/src/schema/usuarios.ts` — DB schema for usuarios table
- `lib/db/src/schema/propuestas.ts` — DB schema for propuestas_casos table
- `artifacts/api-server/src/routes/casos.ts` — API routes for casos + respuestas
- `artifacts/api-server/src/routes/auth.ts` — auth routes (register, login, logout, me)
- `artifacts/api-server/src/routes/propuestas.ts` — community case submission routes
- `artifacts/api-server/src/types/session.d.ts` — session type augmentation (module augmentation, NOT imported at runtime)
- `artifacts/es-legal/src/` — React frontend
  - `src/pages/` — home, game, search, stats, foro, login, registro, proponer, comunidad
  - `src/hooks/use-game.tsx` — game state (score, answered IDs, localStorage)
  - `src/hooks/use-auth.tsx` — auth context (user, login, logout, register)

## Architecture decisions

- OpenAPI-first: spec in `lib/api-spec/openapi.yaml` gates codegen for both frontend hooks and backend Zod validators
- Auth uses express-session + connect-pg-simple (PG session store, table auto-created). Sessions stored server-side; cookies `httpOnly`, `sameSite: lax`, `secure: false` in dev.
- Auth routes NOT in OpenAPI spec — use direct fetch in `use-auth.tsx` hook (avoid codegen complexity for simple session auth)
- `lib/api-zod/src/index.ts` exports only from `./generated/api` (not types/) to avoid duplicate exports conflict
- Casos routes define fixed paths before `/:id` so `/aleatorio`, `/categorias`, `/stats` don't get captured by the param route
- Game state (score, seen case IDs) is persisted in localStorage via `use-game.tsx` hook
- 30 casos CIP de ética profesional cubriendo todas las categorías (15 originales + 8 de Informática/Sistemas + otras)
- Ethics filter for propuestas: keyword-based validation (must mention engineering/tech terms + ethics terms, min 80 chars description)
- Session type augmentation in `src/types/session.d.ts` uses `import "express-session"` to enable module augmentation — must NOT be runtime-imported (esbuild cannot resolve `.d.ts` files)
- `connectPg(expressSession as any)` — type cast needed due to @types/connect-pg-simple incompatibility with the express-session default export type

## Product

- Home page with game intro and live score display
- Game (/jugar): random legal cases, 3-option voting (Legal/Ilegal/Depende), animated feedback with law references and consequences, confetti on correct answers, progress tracking
- Search (/buscar): full-text search across case titles/descriptions, filter by category
- Stats (/estadisticas): totals, breakdown by category and by correct answer type
- Login (/login): email + password login, session-based auth
- Registro (/registro): username + email + password registration with password strength indicator
- Comunidad (/comunidad): view user-submitted ethics cases, CTA for non-logged users
- Proponer (/proponer): authenticated form to submit ethics cases with keyword-based ethics filter

## User preferences

- Spanish-language app for Peruvian users
- Color palette: Rojo Perú (#C8102E), blanco, acentos dorados

## Gotchas

- Always run `pnpm run typecheck:libs` after schema changes before running API server typecheck
- After OpenAPI spec changes, re-run codegen before using updated types
- `canvas-confetti` is installed in `artifacts/es-legal` (not workspace catalog)
- `src/types/session.d.ts` is a TypeScript type-only file — NEVER import it with `import "./types/session"` as esbuild will fail. It's auto-included by tsc via `include: ["src"]`.
- `connectPg` from `connect-pg-simple` requires `as any` cast for the session argument due to type incompatibility

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
