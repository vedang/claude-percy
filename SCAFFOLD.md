# Tooling provenance

The source is the tracked `typescript/` folder in `/Users/vedang/src/unravel-team/metaprogramming/metaprogramming.root`, revision `19931d98` (2026-11-05 working-copy revision). `jj file list typescript` supplied the copy inventory. No untracked template files or dependency directories were copied.

This repository keeps pnpm 12.4.1, Biome, TypeScript, Vitest, Knip, jscpd, the release/version scripts, and the Makefile target names. The Makefile uses the direct pnpm executable. The coordinator approved this adaptation on 2026-11-11.

Next.js, React, Docker, Fly, database migrations, dbmate, and the example doubling function do not belong in a local mod. They are omitted. The inherited infrastructure and publishing target names fail with an explicit not-applicable message. Hegel is deferred until a real property test needs it. There is no server.

`src/cli.ts`, `src/version.ts`, and `src/index.ts` remain a version-only tooling scaffold. They do not compact or recall conversations. `tests/release.test.ts` exercises the release script's read-only version command and invalid-command rejection. There are currently no property, integration, or paid-model tests. A passing empty selector is not product evidence.

`pnpm-lock.yaml` was created by Jeeves with `pnpm --store-dir "$PWD/.cache/pnpm/store" install` after the manifest changed. The Next-based template lockfile was not copied.

The Excalidraw kit, renderer, and initial HTML builder come from an earlier architecture reference. The kit retains its style. The renderer uses a fresh headless Chrome profile, not the user's browser session. The builder is adapted to two local pages and has no client links, telemetry, or remote scripts.
