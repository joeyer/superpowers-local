import { test, expect } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { getCurrentProjectSlug, _resetProjectSlugCache } from '../src/project-slug';

test('slug resolves without the gstack-slug binary', () => {
  _resetProjectSlugCache();
  const slug = getCurrentProjectSlug();
  expect(typeof slug).toBe('string');
  expect(slug.length).toBeGreaterThan(0);
});

test('no source file references a gstack bin or skill path', () => {
  const dir = path.join(import.meta.dir, '../src');
  const offenders: string[] = [];
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.ts')) continue;
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    if (src.includes('skills/gstack') || src.includes('gstack-slug') || src.includes('gstack-telemetry-log') || src.includes('gstack-config')) {
      offenders.push(f);
    }
  }
  expect(offenders).toEqual([]);
});
