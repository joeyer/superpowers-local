import { test, expect } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { resolveConfig } from '../src/config';

test('state dir is .superpowers, not .gstack', () => {
  const cfg = resolveConfig({}); // no BROWSE_STATE_FILE → derives from git root/cwd
  expect(cfg.stateDir.endsWith('.superpowers')).toBe(true);
  expect(cfg.stateFile.endsWith('browse.json')).toBe(true);
  expect(cfg.stateDir).not.toContain('.gstack');
});

test('no source file hardcodes a .gstack state path', () => {
  const dir = path.join(import.meta.dir, '../src');
  const offenders: string[] = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.ts')) continue;
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    // match a path literal containing .gstack (e.g. '.gstack/', "/.gstack")
    if (/['"`][^'"`]*\.gstack(?:[\/'"`]|$)/.test(src)) offenders.push(f);
  }
  expect(offenders).toEqual([]);
});
