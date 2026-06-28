# browse — superpowers browser driver

The browser-control engine bundled into superpowers. A thin CLI (`$B`) talks over
HTTP to a persistent local Playwright/Chromium daemon — all via the Bash tool and
plain stdout (deliberately **not** MCP). Ported from gstack's `browse` and
de-gstackified (state under `.superpowers/`, no gstack bins/services).

This is the **driver ("plugin") layer**. The **skill layer** under
`../skills/` (browser-control, browser-verification, …) composes it into the
verification closed-loop. See `DEFERRED.md` for what's vendored vs trimmed.

## Setup

From the superpowers plugin root:

```bash
./setup          # bun install + build Windows daemon bundle + install Chromium
```

`./setup` is **mandatory after a fresh clone on Windows**, not optional: the
daemon there runs from `browse/dist/server-node.mjs`, which is a build artifact
(gitignored, see the repo `.gitignore`). Without it the CLI hard-fails with
`server-node.mjs not found. Run \`bun run build\``. On macOS/Linux the daemon
runs from source, so setup is only needed to install deps + Chromium.

If Chromium can't download (some networks throttle the CDN), point the driver at
a system browser:

```bash
export SUPERPOWERS_CHROMIUM_PATH="/c/Program Files/Google/Chrome/Application/chrome.exe"
```

## Quick start

```bash
bun run browse/src/cli.ts goto https://example.com   # or: bin/browse goto ...
bun run browse/src/cli.ts text
bun run browse/src/cli.ts snapshot      # accessibility tree with @e refs
bun run browse/src/cli.ts click @e3
bun run browse/src/cli.ts stop
```

State (port, token, logs) lives per-project under `.superpowers/`.

## Tests

```bash
bun run test:browse    # from superpowers root
```

- In-process browser tests (`snapshot.test.ts`) **skip on Windows** — bun can't
  drive Playwright Chromium in-process there (oven-sh/bun#4253); the daemon runs
  as a Node bundle instead. The cross-platform e2e gate is `smoke-e2e.test.ts`.
