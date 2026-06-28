#!/usr/bin/env node
/**
 * Frontend detection (three-tier) for browser-verification.
 *
 * Decides whether a project is a browser-verifiable frontend, so the
 * verification loop only runs where it makes sense.
 *
 * Usage:  node detect-frontend.mjs [dir]    (dir defaults to cwd)
 * Output: a single JSON line:
 *   { "tier": "frontend"|"not-frontend"|"uncertain",
 *     "evidence": [ ... ],
 *     "devCommand": "<runner> run <script>" | null,
 *     "urlGuess": "http://localhost:<port>" | null }
 *
 * Tiers:
 *   frontend     → run the browser verification loop
 *   not-frontend → skip silently; hand back to CLI verification
 *   uncertain    → ask the human partner whether to verify in a browser
 */
import * as fs from 'fs';
import * as path from 'path';

const dir = path.resolve(process.argv[2] || process.cwd());
const evidence = [];

const FRONTEND_DEPS = [
  'react', 'react-dom', 'vue', 'svelte', '@sveltejs/kit', '@angular/core',
  'solid-js', 'preact', 'next', 'nuxt', 'astro', 'gatsby', 'vite',
  'react-scripts', 'remix', '@remix-run/react', 'qwik',
];
// Common dev-server default ports by tooling, for a URL guess.
const PORT_BY_DEP = { vite: 5173, next: 3000, nuxt: 3000, 'react-scripts': 3000, gatsby: 8000, astro: 4321 };
const BACKEND_DEPS = ['express', 'fastify', 'koa', '@nestjs/core', 'hapi', 'restify'];

function exists(...p) { try { return fs.existsSync(path.join(dir, ...p)); } catch { return false; } }

let pkg = null;
if (exists('package.json')) {
  try { pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')); } catch { /* malformed */ }
}

const deps = pkg ? { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) } : {};
const depNames = Object.keys(deps);
const frontendHits = FRONTEND_DEPS.filter((d) => depNames.includes(d));
const backendHits = BACKEND_DEPS.filter((d) => depNames.includes(d));

// HTML entry points anywhere obvious.
const htmlSpots = ['index.html', path.join('public', 'index.html'), path.join('src', 'index.html'), path.join('app', 'index.html')];
const htmlFound = htmlSpots.filter((h) => exists(h));

// A dev server script.
const scripts = (pkg && pkg.scripts) || {};
const devScriptName = ['dev', 'start', 'serve'].find((s) => scripts[s]);

// Pick a runner.
const runner = exists('bun.lock') || exists('bun.lockb') ? 'bun'
  : exists('pnpm-lock.yaml') ? 'pnpm'
  : exists('yarn.lock') ? 'yarn'
  : 'npm';
const devCommand = devScriptName ? `${runner} run ${devScriptName}` : null;

let urlGuess = null;
for (const d of frontendHits) { if (PORT_BY_DEP[d]) { urlGuess = `http://localhost:${PORT_BY_DEP[d]}`; break; } }
if (!urlGuess && htmlFound.length) urlGuess = null; // static; the skill asks/serves

if (frontendHits.length) evidence.push(`frontend deps: ${frontendHits.join(', ')}`);
if (htmlFound.length) evidence.push(`html entry: ${htmlFound.join(', ')}`);
if (devCommand) evidence.push(`dev server: ${devCommand}`);
if (backendHits.length) evidence.push(`backend deps: ${backendHits.join(', ')}`);
if (!pkg) evidence.push('no package.json');

let tier;
if (frontendHits.length > 0) {
  tier = 'frontend';
} else if (htmlFound.length > 0) {
  // Has a web page but no framework — frontend if it can be served, else uncertain.
  tier = devCommand || htmlFound.includes('index.html') ? 'frontend' : 'uncertain';
} else if (backendHits.length > 0 || (pkg && depNames.length > 0)) {
  // A real package with deps but no web indicators → backend / CLI / library.
  tier = 'not-frontend';
} else {
  tier = pkg ? 'uncertain' : 'not-frontend';
}

process.stdout.write(JSON.stringify({ tier, evidence, devCommand, urlGuess }) + '\n');
