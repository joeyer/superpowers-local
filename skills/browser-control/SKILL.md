---
name: browser-control
description: Use when you need to drive a real browser — open a page, inspect or interact with a running web app, capture screenshots/console/network — via the bundled headless browser daemon
---

# Browser Control

Drive a real Chromium through the bundled `browse` daemon (Playwright over a thin
CLI, all via Bash + stdout). This is the **driver layer**: it opens pages, reads
them, interacts, and captures evidence. It does not decide what is correct — the
`browser-verification` skill does that.

**Core principle:** Snapshot before you act. Refs go stale — re-snapshot, never guess.

## The command

The driver lives in this plugin at `browse/src/cli.ts`. Resolve its root, then set `$B`:

```bash
# Prefer the plugin root; fall back to deriving it from the skill dir
# (.../skills/browser-control → ../../browse), then the cwd.
ROOT="${CLAUDE_PLUGIN_ROOT:-${CLAUDE_SKILL_DIR:+$CLAUDE_SKILL_DIR/../..}}"
ROOT="${ROOT:-$PWD}"
B="bun run $ROOT/browse/src/cli.ts"
$B status        # daemon health; auto-starts on first command, auto-stops when idle
```

If the bundled Chromium isn't installed (e.g. the download was blocked), point at
a system browser — the driver honors it in headless and headed mode:

```bash
export SUPERPOWERS_CHROMIUM_PATH="/c/Program Files/Google/Chrome/Application/chrome.exe"
```

First time on a machine, run `./setup` from the plugin root (installs deps,
builds the Windows daemon bundle, installs Chromium).

## Default: attach to the user's EXISTING browser, then fall back to launching

The driver resolves a browser in this order **by default**:

1. **Existing browser (preferred).** It auto-probes for an already-open browser
   exposing a debug port (default `127.0.0.1:9222`) and attaches over CDP —
   reusing the user's real, already-logged-in session (cookies/localStorage).
2. **Launch (fallback).** If none is found, it launches a fresh browser
   (system Chrome via `SUPERPOWERS_CHROMIUM_PATH`, else bundled Chromium).

To make the user's browser attachable, they start Chrome once with a debug port:

```bash
chrome --remote-debugging-port=9222 --user-data-dir=<their profile>
```

When attached, the driver **adopts** the user's open tabs (list/switch with
`$B tabs` / `$B tab <id>`) but opens its **own active working tab** so `goto`
never navigates over a page they're looking at. On `$B stop` it **detaches
without closing the user's browser**.

```bash
$B status     # Mode: cdp  → attached;  Mode: launched → fresh browser
$B tabs       # adopted real tabs + our working tab
```

Controls:
- `SUPERPOWERS_CDP_ENDPOINT="http://host:port"` — attach to an explicit endpoint.
- `SUPERPOWERS_CDP_PORTS="9222,9333"` — ports to auto-probe (default `9222`).
- `SUPERPOWERS_NO_CDP=1` (or `SUPERPOWERS_CDP_ENDPOINT=none`) — skip attach, always launch.

This makes debugging behind auth the default: verify against the session the user
already set up, no re-login.

## The Iron Law

```
NEVER act on a ref you did not just snapshot.
```

SPAs mutate the DOM without navigating. A `@e3` from an old snapshot may point at
nothing. The driver fails fast (~5ms) telling you to re-snapshot — do it, don't
retry blindly.

## The loop

```dot
digraph browse {
  goto [label="$B goto <url>  +  $B wait --load"];
  snap [label="$B snapshot  → @e refs"];
  act  [label="$B click/fill/select @ref"];
  verify [label="$B snapshot -D  (diff: did it work?)"];
  evidence [label="$B screenshot / console --errors / network"];
  goto -> snap -> act -> verify -> snap [label="ref stale / next step"];
  verify -> evidence [label="capture"];
}
```

1. **Navigate:** `$B goto <url>` then `$B wait --load` (or `--networkidle`).
2. **See:** `$B snapshot` for the accessibility tree with `@e` refs; `$B text`
   for clean text; `$B snapshot -i` for interactive-only.
3. **Act:** `$B click @e5`, `$B fill <sel> <value>`, `$B select`, `$B type`, `$B press`.
4. **Confirm the action worked:** `$B snapshot -D` shows what changed since the
   last snapshot. Don't assume a click did anything — verify.
5. **Capture evidence:** `$B screenshot out.png`, `$B console --errors`,
   `$B network`. This is what `verification-before-completion` needs.
6. **Stop when done:** `$B stop` (or let it auto-stop after idle).

## Red Flags — STOP

| Thought | Reality |
|---------|---------|
| "I'll click @e3 from the earlier snapshot" | DOM may have changed. Re-snapshot first. |
| "The click probably worked" | Run `snapshot -D` and confirm. Evidence, not assumption. |
| "It says no console errors, good enough" | For a UI claim, also screenshot + check the actual element state. |
| "Chromium won't launch, I'll skip" | Set `SUPERPOWERS_CHROMIUM_PATH` to a system browser, or run `./setup`. Don't fake it. |

## Reference

Full command surface: [references/browser-commands.md](references/browser-commands.md).

## Next

When the goal is to **verify a change works** (not just poke at a page), this
skill is the engine — use `browser-verification`, which drives the
detect → verify → fix-via-TDD → re-verify loop and feeds
`verification-before-completion`.
