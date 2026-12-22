import { evaluate, scanBody } from './engine';
import { scoringInput, type ScoringDocument } from './scoring';

// Until property-wide eligibility is resolved, only these server-owned samples
// may reach Workers AI. No client text, URLs, screenshots or identity metadata.
const samples = {
  delivery: [
    'en',
    'Your parcel will be delivered tomorrow between 10 AM and 2 PM. No additional payment is required.',
  ],
  recruitment: [
    'en',
    'Congratulations! You have been selected for a remote position. To reserve your placement, transfer a refundable onboarding deposit of Rs. 2,500 today. Your appointment letter will be issued after payment.',
  ],
  hindi: ['hi', 'घर बैठे नौकरी के लिए पहले पंजीकरण शुल्क भेजें।'],
  bengali: ['bn', 'আপনি লটারি জিতেছেন। পুরস্কার পেতে প্রসেসিং ফি পাঠান।'],
} as const;
export type Example = keyof typeof samples;
export function syntheticCase(name: Example) {
  if (!Object.hasOwn(samples, name)) throw Error('Unknown sample');
  const [language, text] = samples[name];
  const data = scanBody.parse({ input: { kind: 'Message', text }, language });
  const base = evaluate(data, 'synthetic', 0);
  const payload = scoringInput(base, data.input, true);
  if (!payload) throw Error('Ineligible sample');
  return { base, input: data.input, payload };
}
let allowed: Set<string> | undefined;
export function approvedSample(doc: ScoringDocument) {
  allowed ??= new Set(
    (Object.keys(samples) as Example[]).map((k) =>
      JSON.stringify(syntheticCase(k).payload.document),
    ),
  );
  return allowed.has(JSON.stringify(doc));
}
