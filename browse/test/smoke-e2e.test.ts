import { test, expect } from 'bun:test';
import { spawnSync } from 'child_process';
import * as path from 'path';
import { pathToFileURL } from 'url';

const ROOT = path.join(import.meta.dir, '../..');
const B = (args: string[]) =>
  spawnSync('bun', ['run', 'browse/src/cli.ts', ...args],
    { cwd: ROOT, encoding: 'utf8', timeout: 60000, env: { ...process.env } });

test('drive a local page end to end', () => {
  const f = pathToFileURL(path.join(import.meta.dir, 'fixtures/smoke.html')).href;
  try {
    expect(B(['goto', f]).status).toBe(0);
    expect(B(['text']).stdout).toContain('hello-superpowers');
    B(['click', '#b']);
    expect(B(['text']).stdout).toContain('clicked');
  } finally {
    B(['stop']);
  }
}, 60000); // daemon cold-start + Chrome launch can take ~20s

test('captures uncaught page errors via console --errors', () => {
  const f = pathToFileURL(path.join(import.meta.dir, 'fixtures/pageerror.html')).href;
  try {
    expect(B(['goto', f]).status).toBe(0);
    const errors = B(['console', '--errors']).stdout;
    // Uncaught exceptions are 'pageerror' events, not console messages —
    // the daemon must record them as error-level entries.
    expect(errors).toContain('Uncaught');
    expect(errors).toContain('notDefinedFunction');
  } finally {
    B(['stop']);
  }
}, 60000);
