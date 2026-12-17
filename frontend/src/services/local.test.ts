import { afterEach, expect, it, vi } from 'vitest';
import { createServices } from './local';
import { demos } from './demo';
import { analyse, validate } from '../features/scans/analysis';
import type { ScanRequest } from './contracts';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('keeps the demo login and challenge local by default', async () => {
  vi.useFakeTimers();
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  const { auth } = createServices();
  const results = Promise.all([
    auth.login(demos.user, 'fictional'),
    auth.login(demos.admin, 'fictional'),
    auth.verify('123456'),
  ]);
  await vi.runAllTimersAsync();
  expect(await results).toEqual(['user', 'challenge', true]);
  expect(send).not.toHaveBeenCalled();
});

it('rejects unsupported environment settings before starting services', () => {
  vi.stubEnv('VITE_SERVICE_MODE', 'live');
  expect(() => createServices()).toThrow('Only mock');
  vi.stubEnv('VITE_SERVICE_MODE', 'mock');
  vi.stubEnv('VITE_API_BASE_URL', 'https://example.invalid');
  expect(() => createServices()).toThrow('VITE_API_BASE_URL');
});

it('uses the existing validator and scorer for all four local inputs without fetching links', () => {
  const send = vi.fn();
  vi.stubGlobal('fetch', send);
  const { operations } = createServices({ mode: 'mock' });
  const inputs: ScanRequest[] = [
    { kind: 'Message', text: 'Send your verification code now' },
    { kind: 'Email', sender: 'sender@example.invalid', subject: 'Urgent', text: 'Confirm today' },
    { kind: 'Screenshot', text: 'Reviewed sample', reviewed: true },
    { kind: 'URL', text: 'https://example.invalid/login' },
  ];
  for (const input of inputs) {
    expect(validate(input)).toBeFalsy();
    expect(operations.analyse(input, 'sample', 1)).toEqual(analyse(input, 'sample', 1));
  }
  expect(send).not.toHaveBeenCalled();
});
