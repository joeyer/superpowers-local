/**
 * Test preload: if SUPERPOWERS_CHROMIUM_PATH is unset AND Playwright's bundled
 * Chromium is not installed, fall back to a system Chrome/Edge so the browser
 * e2e tests can run without the ~180MB Playwright download. Harmless when the
 * bundled Chromium exists (we don't override) or no system browser is found.
 */
import * as fs from 'fs';

// Tests must be deterministic: always LAUNCH a fresh browser, never auto-attach
// to a stray debug browser that happens to be open on the dev machine.
process.env.SUPERPOWERS_NO_CDP = '1';

if (!process.env.SUPERPOWERS_CHROMIUM_PATH) {
  let bundledExists = false;
  try {
    const { chromium } = require('playwright');
    const p = chromium.executablePath();
    bundledExists = !!p && fs.existsSync(p);
  } catch {
    bundledExists = false;
  }
  if (!bundledExists) {
    const candidates = [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
      '/usr/bin/google-chrome',
      '/usr/bin/chromium',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) {
        process.env.SUPERPOWERS_CHROMIUM_PATH = c;
        break;
      }
    }
  }
}
