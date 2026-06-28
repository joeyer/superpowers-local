// Unit tests for the `stop` teardown classification in cli.ts.
//
// Bug: `$B stop` asks the server to exit; the HTTP connection drops mid-response
// because the server is doing exactly that. The client's catch block treated the
// dropped connection as a crash, relaunched the daemon, retried `stop`, dropped
// again, and reported a false "Server crashed twice in a row — aborting".
//
// These pin the pure predicates that special-case a dropped connection during
// `stop` as success rather than a crash.

import { describe, it, expect } from 'bun:test';

describe('isConnectionDropError', () => {
  it('classifies ECONNREFUSED / ECONNRESET / fetch failed as connection drops', async () => {
    const { isConnectionDropError } = await import('../src/cli');
    expect(isConnectionDropError({ code: 'ECONNREFUSED' })).toBe(true);
    expect(isConnectionDropError({ code: 'ECONNRESET' })).toBe(true);
    expect(isConnectionDropError(new Error('fetch failed'))).toBe(true);
  });

  it('does not classify unrelated errors as connection drops', async () => {
    const { isConnectionDropError } = await import('../src/cli');
    expect(isConnectionDropError(new Error('boom'))).toBe(false);
    expect(isConnectionDropError({ code: 'EACCES' })).toBe(false);
    expect(isConnectionDropError(null)).toBe(false);
  });
});

describe('isExpectedStopDisconnect', () => {
  it('treats a dropped connection during stop as a successful shutdown', async () => {
    const { isExpectedStopDisconnect } = await import('../src/cli');
    expect(isExpectedStopDisconnect('stop', { code: 'ECONNRESET' })).toBe(true);
    expect(isExpectedStopDisconnect('stop', new Error('fetch failed'))).toBe(true);
  });

  it('does not treat a dropped connection during other commands as success', async () => {
    const { isExpectedStopDisconnect } = await import('../src/cli');
    expect(isExpectedStopDisconnect('goto', { code: 'ECONNRESET' })).toBe(false);
    expect(isExpectedStopDisconnect('status', new Error('fetch failed'))).toBe(false);
  });

  it('does not treat a non-drop error during stop as success', async () => {
    const { isExpectedStopDisconnect } = await import('../src/cli');
    expect(isExpectedStopDisconnect('stop', new Error('boom'))).toBe(false);
  });
});
