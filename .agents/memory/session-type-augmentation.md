---
name: Session type augmentation
description: How to augment express-session types in the api-server without breaking esbuild build.
---

## Rule

Place session type augmentation in `src/types/session.d.ts`. The file must start with `import "express-session"` (to enable module augmentation mode). Never import this file at runtime with `import "./types/session"` — esbuild cannot resolve `.d.ts` files and will fail the build.

## Why

TypeScript's `tsc --noEmit` auto-includes all files under `src/` (per tsconfig `include: ["src"]`), so the `.d.ts` file is picked up for type-checking without any explicit import. But esbuild (used for the production build) does NOT understand `.d.ts` files as runtime modules — it treats the import as a missing module and errors out.

## How to apply

- Put augmentation in `artifacts/api-server/src/types/session.d.ts`
- File content must begin with `import "express-session";` (makes it a module augmentation, not a global script)
- Remove any `import "./types/session"` from app.ts or any .ts file
- This pattern applies to any other declaration augmentation files in esbuild-compiled projects
