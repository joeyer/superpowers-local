/**
 * Project slug resolution for the browse daemon.
 *
 * Used by domain-skills (per-project storage) and sidebar prompt-context
 * injection. Cached after first call — slug is derived from the daemon's
 * git remote (or env override) and doesn't change between commands.
 */

import * as path from 'path';
import * as os from 'os';
import { execSync } from 'child_process';

let cachedSlug: string | null = null;

export function getCurrentProjectSlug(): string {
  if (cachedSlug) return cachedSlug;
  const explicit = process.env.SUPERPOWERS_PROJECT_SLUG;
  if (explicit) {
    cachedSlug = explicit;
    return explicit;
  }
  // Derive from the git remote (owner-repo), falling back to the directory
  // basename. No dependency on any external slug binary.
  try {
    const remote = execSync('git config --get remote.origin.url', {
      encoding: 'utf8',
      timeout: 2000,
    }).trim();
    const m = remote.match(/[:/]([^/]+)\/([^/]+?)(?:\.git)?$/);
    cachedSlug = m ? `${m[1]}-${m[2]}` : path.basename(process.cwd());
  } catch {
    cachedSlug = path.basename(process.cwd()) || 'unknown';
  }
  return cachedSlug;
}

/** Reset cache; for tests only. */
export function _resetProjectSlugCache(): void {
  cachedSlug = null;
}
