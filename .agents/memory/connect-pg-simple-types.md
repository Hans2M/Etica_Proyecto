---
name: connect-pg-simple TypeScript cast
description: Type incompatibility between connect-pg-simple and express-session default export requires an explicit cast.
---

## Rule

Use `connectPg(expressSession as any)` when initializing the PgStore. Add `// eslint-disable-next-line @typescript-eslint/no-explicit-any` before it.

## Why

`@types/connect-pg-simple` expects a callable function `(options?) => RequestHandler` as its argument, but TypeScript sees `import expressSession from "express-session"` as `typeof import("express-session")` which doesn't exactly match that call signature. The `as any` cast is the standard workaround for this specific combination.

## How to apply

```typescript
import expressSession from "express-session";
import connectPg from "connect-pg-simple";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const PgStore = connectPg(expressSession as any);
```
