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
const unavailable = z.object({
  status: z.literal('unavailable'),
  reason: z.enum(['disabled', 'empty', 'low_confidence']).optional(),
});
export async function extractScreenshot(data: FormData, signal: AbortSignal) {
  let value: unknown;
  try {
    value = await change('scans/ocr', data, 'POST', signal);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.code === 'ocrLength')
        return 'More than 5,000 characters detected. Crop the image into sections and scan each separately.';
      if (error.status === 413 || error.code === 'ocrSize')
        return 'Image too large. Crop to 4 MiB or less, 8 megapixels or less and at most 5,000 pixels per side.';
      if (error.status === 415 || error.status === 422)
        return 'Choose a readable PNG or JPEG image.';
      if (error.status === 429)
        return 'Text extraction is busy or rate limited. Wait before retrying or enter text manually.';
      if (error.code === 'ocrResource')
        return 'The image exceeded available processing resources. Crop a smaller section or enter text manually.';
      if (error.code === 'timeout' || error.status === 504)
        return 'Text extraction timed out. Try a smaller crop or enter text manually.';
      if (error.status === 503)
        return 'Text extraction is unavailable. Try a smaller crop or enter text manually.';
    }
    throw error;
  }
  const result = ocr.safeParse(value);
  if (result.success) return result.data;
  const failure = unavailable.safeParse(value);
  if (failure.success) {
    switch (failure.data.reason) {
      case 'disabled':
        return 'Automatic text extraction is turned off. Enter text manually.';
      case 'empty':
        return "No text extracted. We couldn't read this screenshot clearly. Try uploading a clearer or cropped image. You can also copy the text into the Message Scanner.";
      case 'low_confidence':
        return 'The text was unclear. Try a clearer crop or enter text manually.';
    }
  }
  // Older servers returned the same response for disabled and empty OCR.
  return 'Text extraction is unavailable. Enter text manually or try again later.';
}
export const assessments = {
  coercion: 'Possible coercion',
  phishing: 'Possible credential phishing',
  impersonation: 'Possible impersonation',
  payment_fraud: 'Possible payment fraud',
  prize_scam: 'Possible prize scam',
  suspicious_link: 'Suspicious link structure',
  job_scam: 'Possible job or earnings scam',
  ordinary: 'No clear scam signal in the supplied context',
} as const;
const response = summary.extend({
  persisted: bool,
  reputation: z.enum(['listed', 'no_match', 'unknown', 'unavailable']).optional(),
  plan: str.array(),
  language: z.enum(['en', 'hi', 'bn']),
  explanation: str,
  recommendations: str.array(),
  structure: z.array(z.object({ code: str, reason: str })),
  ai: z.object({
    status: str,
    priorityEvidence: num.nullable(),
    classification: z.enum(Object.keys(assessments) as (keyof typeof assessments)[]).optional(),
    modelScore: num.int().min(0).max(100).optional(),
  }),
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
  reputation = false,
  scoring = false,
) {
  if (validate(input)) throw new ApiError('validation');
  const raw = original(input);
  const result = response.parse(
    await change(
      'scans',
      {
        input,
        language,
        ...(reputation && input.kind === 'URL'
          ? { reputationConsent: 'public-domain-prefix-v1' }
          : {}),
        ...(scoring ? { scoringConsent: 'gemini-score-v1' } : ai ? { aiConsent: true } : {}),
      },
      'POST',
      signal,
    ),
  );
  if (
    result.kind !== input.kind ||
    (result.ai.status === 'scored' &&
      (!scoring ||
        !result.ai.classification ||
        result.ai.modelScore === undefined ||
        (result.reputation !== 'listed' && result.ai.modelScore !== result.score))) ||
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
