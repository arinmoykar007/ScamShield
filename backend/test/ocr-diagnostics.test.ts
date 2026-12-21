import { EventEmitter } from 'node:events';
import { afterEach, expect, it, vi } from 'vitest';
import { fork } from 'node:child_process';
import { log } from '../src/config';
import { recognize } from '../src/scans/ocr';

vi.mock('node:child_process', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:child_process')>()),
  fork: vi.fn(),
}));
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it.each([
  'too_long',
  'models_missing',
  'initialization',
  'resource',
  'recognition',
  'decode',
  'timeout',
  'resource_suspected',
  'worker_exit',
])('records only sanitized metadata for %s', async (outcome) => {
  vi.useFakeTimers();
  const child = Object.assign(new EventEmitter(), {
    send: vi.fn(),
    kill: vi.fn(),
    exitCode: null,
    signalCode: null,
  });
  vi.mocked(fork).mockReturnValueOnce(child as unknown as ReturnType<typeof fork>);
  const warning = vi.spyOn(log, 'warn').mockImplementation(() => {});
  const pending = recognize(
    Buffer.from('private image'),
    'en',
    new AbortController().signal,
    'request-id',
  );
  if (outcome === 'timeout') vi.advanceTimersByTime(20000);
  else if (outcome !== 'resource_suspected')
    child.emit('message', {
      failure: outcome === 'worker_exit' ? 'private error' : outcome,
      detail: 'private transcript',
    });
  child.emit('close', null, outcome === 'resource_suspected' ? 'SIGKILL' : null);
  await expect(pending).rejects.toMatchObject({
    status: outcome === 'too_long' ? 422 : outcome === 'timeout' ? 504 : 503,
    code:
      outcome === 'too_long'
        ? 'ocr_too_long'
        : outcome === 'resource' || outcome === 'resource_suspected'
          ? 'ocr_failed_resource'
          : 'ocr_failed',
  });
  expect(warning.mock.calls).toEqual([
    [{ id: 'request-id', outcome, elapsedMs: outcome === 'timeout' ? 20000 : 0 }, 'ocr'],
  ]);
});
