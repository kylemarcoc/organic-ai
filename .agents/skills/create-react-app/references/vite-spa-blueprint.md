# Vite + React 19 SPA Starter Blueprint

Minimal bootstrap wiring for [create-react-app](../SKILL.md) when scaffolding a Vite + React 19 + TypeScript + Tailwind CSS v4 SPA. For declarative rules (ESLint flat config, strict `tsconfig` flags, `AppError`, `ErrorBoundary`, `env.ts`, Tailwind `@theme`), follow the linked canonical docs in [Tech Guardrails](../../../../docs/guardrails/README.md).

## `package.json` scripts and Node floor

```json
{
  "engines": {
    "node": ">=22.0.0"
  },
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "typecheck": "tsc -b --noEmit",
    "lint": "eslint .",
    "format": "prettier --write .",
    "test": "vitest run",
    "test:watch": "vitest",
    "check:cycles": "dpdm --no-warning --no-tree --exit-code circular:1 -T src/main.tsx"
  }
}
```

Adjust `engines.node` to the active Node LTS floor ([JavaScript](../../../../docs/guardrails/shared/javascript.md)), and swap `format` if using Biome instead of Prettier.

## `vite.config.ts`

```ts
import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    sourcemap: 'hidden',
  },
});
```

## `tsconfig.app.json` (`@/*` alias)

Add `paths` inside `compilerOptions` of `tsconfig.app.json` (on Vite split-solution configs) so TypeScript, Vite, Vitest, and `eslint-import-resolver-typescript` resolve `@/*` identically:

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

## `vitest.config.ts` and `src/test/setup.ts`

```ts
// vitest.config.ts
import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      restoreMocks: true,
      clearMocks: true,
    },
  }),
);
```

```ts
// src/test/setup.ts
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
});
```

Add MSW lifecycle hooks (`beforeAll` / `afterEach` / `afterAll`) in `src/test/setup.ts` when remote API mocks are introduced ([Testing](../../../../docs/guardrails/frontend/engineering/testing.md)).

## `index.html`

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>App Name</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

## Entrypoint boundary (`src/main.tsx` and `src/app/AppProviders.tsx`)

Keep `src/main.tsx` focused on DOM mounting, React 19 root error hooks, and stale-chunk preload recovery ([Error Handling](../../../../docs/guardrails/frontend/engineering/error-handling.md)), delegating providers and routing to `src/app/`:

```tsx
// src/main.tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProviders } from '@/app/AppProviders';
import { reportRootError } from '@/app/errorReporting';
import { reloadOnceOnChunkError } from '@/shared/errors/chunkRecovery';
import './index.css';

window.addEventListener('vite:preloadError', (event) => {
  if (reloadOnceOnChunkError(event)) event.preventDefault();
});

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found');
}

createRoot(rootEl, {
  onCaughtError: (error, info) => reportRootError('caught', error, info),
  onUncaughtError: (error, info) => reportRootError('uncaught', error, info),
  onRecoverableError: (error, info) => reportRootError('recoverable', error, info),
}).render(
  <StrictMode>
    <AppProviders />
  </StrictMode>,
);
```

## Shared class-name helper (`src/shared/lib/cn.ts`)

```ts
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

## `.env.example` (when public env vars are used)

```dotenv
VITE_APP_ENV=development
VITE_APP_RELEASE=local-dev
# Uncomment if the app calls a backend API:
# VITE_API_BASE_URL=http://localhost:8000
```
