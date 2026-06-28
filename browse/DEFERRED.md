# Deferred couplings & known gaps (Plan 1 spine)

The full `gstack/browse/src` tree was vendored (63 files). The verification spine
does not require every subsystem; items below are present-but-uncut or stubbed,
to be addressed in later plans.

## External deps deferred (ambient-declared in `src/_external-optional.d.ts`)
- `sharp` — screenshot downscaling for oversize captures (lazy `import()`; screenshots work without it).
- `@huggingface/transformers` — ONNX prompt-injection classifier (lazy; can't dlopen from compiled bun per gstack).
- `@ngrok/ngrok` — pair-agent tunnel (lazy; out of scope for verification).

## Installed deps (on the boot/static path)
- `diff` (+ `@types/diff`) — snapshot/meta unified diff (`snapshot -D`). Core.
- `socks` — socks-bridge proxy (statically imported by server.ts). Kept to boot cleanly; proxy itself is out of scope.

## tsc strictness
- gstack ships NO tsconfig and runs via Bun transpile (no strict type-check gate).
- Our `tsconfig.json` (`strict: true`) surfaces ~18 pre-existing strictness gaps in
  vendored code that gstack runs in production. These are NOT the gate; `bun test` is.
  Do not "fix" them blindly — that risks breaking working code.

## Baseline test status (after Task 2, before de-gstackify)
- 90 pass / 2 fail / 3 errors (92 tests, 6 files).
- Known failures, addressed later:
  1. `config.test.ts` `resolveChromiumProfile` — depends on `GSTACK_HOME`/`resolveGstackHome`
     and asserts POSIX path separators (fails on Windows). → de-gstackify in Task 4 + adjust test.
  2. `config.test.ts` `isServerHealthy` — needs `server-node.mjs` (Windows server bundle from
     `bun run build`, not yet ported). → Task 6/later.
  3. `snapshot.test.ts` — needs Chromium installed (`playwright install chromium`). → Task 6.

## Windows runtime notes (discovered during Plan 1 execution)
- **Daemon runs as a Node bundle on Windows.** Bun can't launch/connect to
  Playwright Chromium in-process on Windows (oven-sh/bun#4253, #9911). `cli.ts`
  hard-fails on Windows without `browse/dist/server-node.mjs`, built by
  `browse/scripts/build-node-server.sh` (now run by `./setup`). Externals added
  vs gstack's script: `sharp`, `@huggingface/transformers`.
- **In-process browser tests skip on Windows.** `snapshot.test.ts` launches
  `BrowserManager` in-process → skipped on win32 (49 skips). The cross-platform
  Windows e2e gate is `smoke-e2e.test.ts`, which drives the Node daemon via the CLI.

## Chromium acquisition
- Playwright's Chromium download (`cdn.playwright.dev`, ~180MB) was throttled to
  ~0% on this network; the npmmirror mirror lacked the Chrome-for-Testing build.
- Fallback implemented: `SUPERPOWERS_CHROMIUM_PATH` (renamed from
  `GSTACK_CHROMIUM_PATH`) now applies in **headless** launch too (was headed-only),
  so the driver runs against a system Chrome/Edge with no download.
- `browse/test/preload-chromium.ts` (bunfig `[test] preload`) auto-detects a
  system browser when the bundled Chromium is absent, so the suite runs here.
- Future enhancement: driver-level auto-fallback to system Chrome when bundled
  Chromium is missing (currently only via env / test preload).

## Subsystems vendored but NOT on the verification path (cut/trim in later plans)
- terminal-agent / sidebar (PTY), pair-agent tunnel, security-sidecar + ONNX classifier,
  domain-skills, browser-skills runtime, cookie-picker UI, socks/proxy, stealth, xvfb.
- Keep pure-string `security.ts` (canary/datamark) and `sanitize.ts` (egress) on the spine.
