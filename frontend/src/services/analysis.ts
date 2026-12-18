import { presentation } from '../components/shared/risk/risk';
import { z } from 'zod';
import { id, str, num, bool, change } from './live';
import { ApiError } from './http';
import { kinds, rules, linkSignals, original, validate } from '../features/scans/analysis';
import type { Language, ScanRequest, AnalysisResult } from './contracts';
export const summary = z.object({
  id,
  date: num,
  kind: z.enum(kinds),
  severity: z.enum(['Low', 'Moderate', 'High', 'Critical', 'Unknown']),
  score: num.int().min(0).max(100).nullable(),
  bookmarked: bool,
  status: z.enum(['Completed', 'Partial', 'Unavailable', 'Failed']),
  ruleVersion: str,
});
export const retained = summary.extend({ plan: str.array(), signals: str.array() });
export const ocr = z.object({
  status: z.enum(['complete', 'partial']),
  confidence: num,
  text: str,
  attachmentId: str,
});
const response = summary.extend({
  persisted: bool,
  plan: str.array(),
  language: z.enum(['en', 'hi', 'bn']),
  explanation: str,
  recommendations: str.array(),
  structure: z.array(z.object({ code: str, reason: str })),
  ai: z.object({ status: str, priorityEvidence: num.nullable() }),
  evidence: z.array(
    z.object({
      label: z.enum(rules.map((r) => r[0])),
      points: num,
      reason: z.enum([
        ...rules.map((r) => r[3]),
        ...Object.values(linkSignals).map(([, reason]) => reason),
      ]),
      match: str,
    }),
  ),
  highlights: z.array(
    z.object({
      start: num.int().nonnegative(),
      end: num.int().positive(),
      evidenceIndex: num.int().nonnegative(),
    }),
  ),
  supplemental: z.object({ hits: z.array(z.object({ label: str })) }).nullish(),
});
export async function analyseLive(
  input: ScanRequest,
  language: Language,
  ai: boolean,
  signal: AbortSignal,
) {
  if (validate(input)) throw new ApiError('validation');
  const raw = original(input);
  const result = response.parse(
    await change('scans', { input, language, ...(ai ? { aiConsent: true } : {}) }, 'POST', signal),
  );
  if (
    result.kind !== input.kind ||
    result.language !== language ||
    result.highlights.some(
      (h) =>
        h.end > raw.length ||
        h.end <= h.start ||
        raw.slice(h.start, h.end) !== result.evidence[h.evidenceIndex]?.match,
    )
  )
    throw new ApiError('invalidResponse');
  const view = {
    ...result,
    ...presentation[result.severity],
    label: result.severity + ' risk',
  } satisfies AnalysisResult;
  return { ...view, raw };
}
export type Result = Awaited<ReturnType<typeof analyseLive>>;
