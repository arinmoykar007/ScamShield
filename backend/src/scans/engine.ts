import { domainToUnicode } from 'node:url';
import { z } from 'zod';
import {
  analyse,
  misleadingHost,
  sensitivePath,
  readablePath,
  shortHost,
  original,
  validate,
  type Input,
} from '../../../frontend/src/features/scans/analysis';
import { requireThat } from '../core';
export const release = 'v1.2.0-rules.3';
export const language = z.enum(['en', 'hi', 'bn']);
const text = z
  .string()
  .max(5000)
  .refine((s) => s.trim().length > 0);
export const scanBody = z.strictObject({
  language,
  aiConsent: z.literal(true).optional(),
  scoringConsent: z.enum(['gemini-score-v1', 'multi-score-v1']).optional(),
  reputationConsent: z.literal('public-domain-prefix-v1').optional(),
  contextConsent: z.literal('minimized-text-v1').optional(),
  input: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('Message'), text }),
    z.strictObject({
      kind: z.literal('Email'),
      text,
      sender: z.string().max(254),
      subject: z.string().max(200),
    }),
    z.strictObject({ kind: z.literal('URL'), text }),
    z.strictObject({
      kind: z.literal('Screenshot'),
      text,
      reviewed: z.literal(true),
      attachmentId: z.string().max(128).optional(),
    }),
  ]),
});
const warnings = {
  en: 'Rule-based estimate only. A low score does not prove safety.',
  hi: 'यह नियमों पर आधारित अनुमान है। कम स्कोर सुरक्षा का प्रमाण नहीं है।',
  bn: 'এটি নিয়মভিত্তিক অনুমান। কম স্কোর নিরাপত্তার প্রমাণ নয়।',
};
const advice = {
  en: 'Verify independently through an official channel before acting.',
  hi: 'कार्रवाई से पहले आधिकारिक माध्यम से स्वतंत्र रूप से पुष्टि करें।',
  bn: 'পদক্ষেপ নেওয়ার আগে সরকারি বা প্রতিষ্ঠানের নিজস্ব মাধ্যমে যাচাই করুন।',
};
export function structures(input: Input) {
  if (input.kind !== 'URL') return [];
  const url = new URL(input.text);
  const indicators: string[] = [];
  if (url.protocol === 'http:') indicators.push('unencrypted_http');
  if (url.hostname.split('.').some((s) => s.startsWith('xn--')))
    indicators.push('internationalized_host');
  if (/^\d+(?:\.\d+){3}$/.test(url.hostname)) indicators.push('numeric_host');
  if (url.hostname.split('.').length > 4) indicators.push('deep_subdomains');
  if (sensitivePath.test(readablePath(url.pathname))) indicators.push('credential_path');
  const host = url.hostname;
  requireThat(
    host.length <= 253 &&
      host.split('.').every((label) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)),
    422,
    'invalid_host',
  );
  if (shortHost.test(host)) indicators.push('shortened_link');
  if (/(?:pay|wallet|invoice|transfer|refund)/i.test(url.pathname)) indicators.push('payment_path');
  if (misleadingHost(host)) indicators.push('possible_lookalike');
  if (/https?%3a|https?:\/\/|%40/i.test(url.pathname + url.search))
    indicators.push('embedded_address');
  if (url.port) indicators.push('nonstandard_port');
  const unicode = domainToUnicode(host);
  if (
    unicode
      .split('.')
      .some((part) => /[a-z]/i.test(part) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(part))
  )
    indicators.push('mixed_script');
  if (/(^|\.)(login|security|account|verify|bank|payment)\.[^.]+\.[^.]+$/i.test(host))
    indicators.push('sensitive_subdomain');
  return indicators;
}
export function evaluate({ input, language }: z.infer<typeof scanBody>, id: string, date: number) {
  requireThat(!validate(input), 422, 'validation');
  requireThat(input.kind !== 'Screenshot' || !input.attachmentId, 501, 'ocr_unavailable');
  const raw = original(input);
  const { score, severity, status, evidence, bookmarked } = analyse(input, id, date);
  const highlights = evidence.map(({ match, start }, evidenceIndex) => {
    requireThat(
      start >= 0 && raw.slice(start, start + match.length) === match,
      500,
      'evidence_mismatch',
    );
    return { start, end: start + match.length, evidenceIndex };
  });
  return {
    id,
    date,
    score,
    severity,
    status,
    weights: evidence.map((e) => e.weight),
    evidence: evidence.map(({ label, points, reason, match }) => ({
      label,
      points,
      reason,
      match,
    })),
    bookmarked,
    highlights,
    language,
    kind: input.kind,
    ruleVersion: release,
    method: 'rules',
    ocrPerformed: false,
    structuralIndicators: structures(input),
    explanation: warnings[language],
    recommendations: [advice[language]],
  };
}
