import { test, expect } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';

test('setup script exists and installs chromium', () => {
  const s = fs.readFileSync(path.join(import.meta.dir, '../../setup'), 'utf8');
  expect(s).toContain('playwright install chromium');
  expect(s).toContain('bun install');
});
