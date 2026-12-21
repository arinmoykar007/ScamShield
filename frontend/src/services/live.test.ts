// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { change, identity, exportHistory } from './live';
import { printText } from '../features/scans/report';
import { analyseLive, extractScreenshot } from './analysis';
it.each([
  [{}, 415, 'PNG or JPEG'],
  [{}, 413, 'Image too large'],
  [{ code: 'image_too_large' }, 422, 'Image too large'],
  [{}, 429, 'busy'],
  [{ code: 'ocr_failed_resource' }, 503, 'available processing resources'],
  [{}, 504, 'timed out'],
  [{ status: 'unavailable' }, 200, 'is unavailable'],
  [{ status: 'unavailable', reason: 'disabled' }, 200, 'turned off'],
  [{ status: 'unavailable', reason: 'empty' }, 200, 'No text extracted'],
  [{ status: 'unavailable', reason: 'low_confidence' }, 200, 'unclear'],
  [{ code: 'ocr_failed' }, 503, 'is unavailable'],
  [{}, 200, 'is unavailable'],
] as const)(
  'handles OCR response %j without inferring empty text',
  async (body, status, message) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(body, { status })));
    expect(await extractScreenshot(new FormData(), new AbortController().signal)).toContain(
      message,
    );
  },
);
it('prints inert summary text and removes the temporary document', () => {
  let output = '',
    elements = 0;
  const append = document.body.append.bind(document.body);
  const spy = vi.spyOn(document.body, 'append').mockImplementation((...nodes) => {
    append(...nodes);
    const frame = nodes[0];
    if (frame instanceof HTMLIFrameElement && frame.contentWindow) {
      const target = frame.contentWindow;
      target.print = () => {
        output = target.document.body.textContent ?? '';
        elements = target.document.body.childElementCount;
      };
    }
  });
  try {
    const sample = '<strong>synthetic</strong>';
    printText('summary', sample);
    expect(output).toBe(sample);
    expect(elements).toBe(0);
    expect(document.querySelector('iframe')).toBeNull();
  } finally {
    spy.mockRestore();
  }
});
afterEach(() => {
  vi.unstubAllGlobals();
});
it('binds CSRF to same-origin writes and clears it on logout', async () => {
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ stage: 'challenge', csrfToken: 'synthetic' }))
    .mockResolvedValueOnce(new Response('summary'))
    .mockResolvedValueOnce(new Response(null, { status: 204 }))
    .mockResolvedValueOnce(Response.json({ accepted: true }));
  vi.stubGlobal('fetch', send);
  await identity.current();
  expect(await exportHistory({})).toBe('summary');
  await identity.logout();
  await change('auth/recover', {});
  expect(send.mock.calls.map(([, init]) => new Headers(init?.headers).has('X-CSRF-Token'))).toEqual(
    [false, true, true, false],
  );
  expect(
    send.mock.calls.every(
      ([url, init]) =>
        String(url).startsWith(location.origin + '/api/v1/') &&
        init?.credentials === 'same-origin' &&
        init.redirect === 'error',
    ),
  ).toBe(true);
});
it('fails closed on unavailable APIs and malformed server responses', async () => {
  const send = vi
    .fn()
    .mockRejectedValueOnce(Error('offline'))
    .mockResolvedValueOnce(Response.json({ stage: 'active', role: 'admin' }));
  vi.stubGlobal('fetch', send);
  await expect(identity.current()).rejects.toMatchObject({ code: 'network' });
  await expect(identity.current()).rejects.toMatchObject({ code: 'invalidResponse' });
});
it('does not infer AI consent and rejects mismatched source offsets', async () => {
  const data = {
    id: 'test',
    kind: 'Message',
    date: 1,
    severity: 'Low',
    score: 28,
    status: 'Completed',
    bookmarked: false,
    ruleVersion: 'test',
    persisted: false,
    plan: [],
    language: 'en',
    explanation: 'test',
    recommendations: [],
    structure: [],
    ai: { status: 'not_requested', priorityEvidence: null },
    evidence: [
      {
        label: 'Urgent language',
        points: 28,
        reason: 'Time pressure can discourage verification.',
        match: 'Urgent',
      },
    ],
    highlights: [{ start: 0, end: 6, evidenceIndex: 0 }],
  };
  const send = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(data))
    .mockResolvedValueOnce(
      Response.json({ ...data, highlights: [{ start: 1, end: 6, evidenceIndex: 0 }] }),
    );
  vi.stubGlobal('fetch', send);
  const scan = (scoring = false) =>
    analyseLive(
      { kind: 'Message', text: 'Urgent test' },
      'en',
      false,
      new AbortController().signal,
      false,
      scoring,
    );
  expect((await scan()).score).toBe(28);
  expect(send.mock.calls[0][1]?.body).not.toContain('aiConsent');
  expect(send.mock.calls[0][1]?.body).not.toContain('scoringConsent');
  await expect(scan()).rejects.toMatchObject({ code: 'invalidResponse' });
  const scored = {
    ...data,
    ai: { status: 'scored', priorityEvidence: null, modelScore: 28, classification: 'coercion' },
  };
  send.mockResolvedValueOnce(Response.json(scored)).mockResolvedValueOnce(Response.json(scored));
  expect((await scan(true)).ai.status).toBe('scored');
  expect(JSON.parse(String(send.mock.calls[2][1]?.body))).toMatchObject({
    scoringConsent: 'gemini-score-v1',
  });
  await expect(scan()).rejects.toMatchObject({ code: 'invalidResponse' });
});

it('allows a cold start for session reads without retrying writes', async () => {
  vi.useFakeTimers();
  const send = vi
    .fn<typeof fetch>()
    .mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(() => resolve(Response.json({ stage: 'guest' })), 65000),
        ),
    );
  vi.stubGlobal('fetch', send);
  try {
    const session = identity.current();
    await vi.advanceTimersByTimeAsync(65000);
    await expect(session).resolves.toMatchObject({ stage: 'guest' });
    const failed = expect(change('auth/login', {})).rejects.toMatchObject({ code: 'timeout' });
    await vi.advanceTimersByTimeAsync(20000);
    await failed;
    expect(send).toHaveBeenCalledTimes(2);
  } finally {
    vi.useRealTimers();
  }
});
