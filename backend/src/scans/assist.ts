import {
  contextualRequest,
  prepare,
  reconcile,
  type ContextDocument,
  type ContextProvider,
} from './context';
import type { scanBody } from './engine';
import { day, reserve, gate, failure, record, scoringDeadlineMs } from './providers';
import { eligibleRoot, type Reputation, type Verdict } from './reputation';
import { riskFor } from '../../../frontend/src/components/shared/risk/risk';
import { z } from 'zod';
import { rules } from '../../../frontend/src/features/scans/analysis';
import type { Config } from '../config';
import type { evaluate } from './engine';
import { isIP } from 'node:net';
import { domainToUnicode } from 'node:url';
import ipaddr from 'ipaddr.js';
import { resetDelay, type Receipt } from './chat';
import {
  scoringInput,
  scoringRequest,
  verifyScore,
  type Scorer,
  type ScoringDocument,
} from './scoring';

type Result = ReturnType<typeof evaluate>;
type Context = {
  kind: Result['kind'];
  language: Result['language'];
  indicators: string[];
  strengths: ('weak' | 'moderate' | 'strong')[];
};
export interface AiProvider {
  analyze(context: Context, signal: AbortSignal, user?: string): Promise<unknown>;
}
export type { Reputation } from './reputation';
export const structuralReasons: Record<string, string> = {
  unencrypted_http: 'HTTP does not protect the connection with TLS.',
  numeric_host: 'A numeric address can obscure the site identity.',
  internationalized_host: 'Check the internationalized hostname carefully.',
  deep_subdomains: 'Several subdomains can distract from the actual registered domain.',
  credential_path: 'The path suggests sensitive account or sign-in activity.',
  payment_path: 'The path suggests payments or transfers.',
  shortened_link: 'A short link can conceal its destination.',
  possible_lookalike: 'Compare the spelling with the official address.',
  mixed_script: 'A label contains characters from multiple writing systems.',
  embedded_address: 'The address embeds another address or an encoded separator.',
  nonstandard_port: 'This link specifies a non-default port.',
  sensitive_subdomain: 'This subdomain uses a security or payment term.',
};
export function publicHost(value: string) {
  let u: URL;
  try {
    u = new URL(value);
  } catch {
    return;
  }
  const h = u.hostname.toLowerCase().replace(/\.$/, '');
  if (
    !['https:', 'http:'].includes(u.protocol) ||
    u.username ||
    u.password ||
    u.port ||
    !h.includes('.') ||
    h.includes(':') ||
    /(^|\.)(localhost|local|internal|invalid|test|example|home|lan|arpa|onion|nip\.io|sslip\.io)$/.test(
      h,
    ) ||
    h.startsWith('metadata.') ||
    !domainToUnicode(h)
  )
    return;
  if (isIP(h) && ipaddr.parse(h).range() !== 'unicast') return;
  if (!h.split('.').every((p) => /^[a-z0-9-]{1,63}$/.test(p))) return;
  return h;
}
const response = z.strictObject({
  priority: z.string().max(50),
  category: z.enum(['pressure', 'identity', 'payment', 'credentials', 'link', 'offer']),
});
const contexts = [
  'pressure',
  'credentials',
  'identity',
  'payment',
  'offer',
  'link',
  'offer',
] as const;
const instructions = {
  pressure: [
    'Pause before acting on a deadline.',
    'समय के दबाव में कार्रवाई न करें।',
    'সময়ের চাপে কাজ করবেন না।',
  ],
  credentials: [
    'Never share a password or one-time code.',
    'पासवर्ड या ओटीपी साझा न करें।',
    'পাসওয়ার্ড বা ওটিপি শেয়ার করবেন না।',
  ],
  identity: [
    'Confirm the claimed identity independently.',
    'पहचान की अलग से पुष्टि करें।',
    'পরিচয় আলাদাভাবে যাচাই করুন।',
  ],
  payment: [
    'Stop payment and contact your bank if money was sent.',
    'भुगतान रोकें। पैसे भेजे हैं तो बैंक से संपर्क करें।',
    'অর্থ পাঠালে ব্যাংকে যোগাযোগ করুন।',
  ],
  offer: [
    'Verify the offer without paying a fee.',
    'शुल्क दिए बिना प्रस्ताव की पुष्टि करें।',
    'ফি না দিয়ে অফার যাচাই করুন।',
  ],
  link: [
    'Avoid the link and use the official app.',
    'लिंक से बचें और आधिकारिक ऐप खोलें।',
    'লিংক এড়িয়ে অফিসিয়াল অ্যাপ ব্যবহার করুন।',
  ],
};
export function gemini(
  config: NonNullable<Config['gemini']>,
): AiProvider & ContextProvider & Scorer {
  const run = gate('ai', 10);
  return {
    score(document, signal, user, _accept, observe) {
      return run(user, signal, () => send(document, signal, scoringRequest, observe));
    },
    review(document, signal) {
      return run('context', signal, () => send(document, signal, contextualRequest));
    },
    analyze(context, signal, user = 'labels') {
      return run(user, signal, () => send(context, signal));
    },
  };
  async function send(
    context: Context | ContextDocument | ScoringDocument,
    signal: AbortSignal,
    contextual?: typeof contextualRequest | typeof scoringRequest,
    observe?: (r: Receipt) => void,
  ) {
    signal.throwIfAborted();
    await reserve(day.format(Date.now()), Math.min(20, config.daily));
    signal.throwIfAborted();
    const r = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/' +
        config.model +
        ':generateContent',
      {
        method: 'POST',
        signal,
        redirect: 'error',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.apiKey },
        body: JSON.stringify({
          ...(contextual ? { systemInstruction: contextual.systemInstruction } : {}),
          contents: [
            {
              parts: [
                {
                  text: contextual
                    ? JSON.stringify(context)
                    : 'Only contextual rule matches are supplied. Prioritize strong credential or payment requests over supporting urgency, identity and link signals. Strengths correspond to indicators in order. Do not infer sender authenticity, intent beyond the labels or safety. Return its exact label as priority and corresponding category. Mapping: ' +
                      JSON.stringify(
                        Object.fromEntries(rules.map(([name], i) => [name, contexts[i]])),
                      ) +
                      ' Context: ' +
                      JSON.stringify(context),
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: 512,
            responseMimeType: 'application/json',
            responseJsonSchema: contextual
              ? contextual.schema
              : {
                  type: 'object',
                  properties: {
                    priority: { type: 'string' },
                    category: { type: 'string', enum: contexts },
                  },
                  required: ['priority', 'category'],
                },
          },
        }),
      },
    );
    observe?.({
      http: r.status,
      delay: resetDelay(r.headers),
      limit: null,
      left: null,
      tpm: null,
      tokensLeft: null,
    });
    if (!r.ok || !r.body) {
      await r.body?.cancel();
      throw failure(r.status, resetDelay(r.headers));
    }
    const reader = r.body.getReader();
    let bytes = 0;
    const chunks: Uint8Array[] = [];
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.length;
      if (bytes > 16384) {
        await reader.cancel();
        return null;
      }
      chunks.push(part.value);
    }
    try {
      const candidates = JSON.parse(Buffer.concat(chunks).toString()).candidates;
      if (!Array.isArray(candidates) || candidates.length !== 1) return null;
      const c = candidates[0];
      if (
        !Array.isArray(c.content.parts) ||
        c.content.parts.length !== 1 ||
        typeof c.content.parts[0].text !== 'string' ||
        c.content.parts[0].functionCall
      )
        return null;
      return c.finishReason === 'STOP' ? JSON.parse(c.content.parts[0].text) : null;
    } catch {
      return null;
    }
  }
}
async function bounded<T>(signal: AbortSignal, run: () => Promise<T>) {
  signal.throwIfAborted();
  let cancel: () => void = () => {};
  const aborted = new Promise<never>((_, reject) => {
    cancel = () => reject(Error());
    signal.addEventListener('abort', cancel, { once: true });
  });
  try {
    return await Promise.race([run(), aborted]);
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}
let inflight = 0;
export async function assist(
  result: Result,
  consent: boolean,
  provider?: AiProvider,
  signal = AbortSignal.timeout(6000),
  reputation?: Reputation,
  url?: string,
  user?: string,
  prediction?: NonNullable<ReturnType<typeof verifyScore>>,
) {
  const { weights, ...assessment } = result;
  const labels = result.evidence.map((e) => e.label);
  const indicators = labels.map((label) => contexts[rules.findIndex(([name]) => name === label)]);
  const started = Date.now();
  let status = 'not_requested',
    priority = -1;
  const timed = AbortSignal.any([signal, AbortSignal.timeout(6000)]);
  if (consent && labels.length) {
    status = 'unavailable';
    if (provider && inflight < 2 && !timed.aborted) {
      inflight++;
      try {
        const raw = await bounded(timed, () =>
          provider.analyze(
            {
              kind: result.kind,
              language: result.language,
              indicators: [...labels],
              strengths: weights.map((weight) =>
                weight >= 60 ? 'strong' : weight >= 30 ? 'moderate' : 'weak',
              ),
            },
            timed,
          ),
        );
        timed.throwIfAborted();
        const choice = response.safeParse(raw);
        status = 'invalid_response';
        if (choice.success) {
          const idx = labels.findIndex((label) => label === choice.data.priority);
          if (idx >= 0 && indicators[idx] === choice.data.category) {
            priority = idx;
            status = 'assisted';
          }
        }
      } catch {
        status = 'unavailable';
      } finally {
        inflight--;
      }
    }
  } else if (consent) status = 'no_evidence';
  if (status === 'invalid_response') record('ai', 'invalid_response', started);
  const lang = ['en', 'hi', 'bn'].indexOf(result.language);
  const rationale = [
    [
      'Time pressure can rush a decision.',
      'जल्दबाज़ी में निर्णय हो सकता है।',
      'সময়ের চাপ সিদ্ধান্তকে প্রভাবিত করতে পারে।',
    ],
    [
      'A request for secrets can expose an account.',
      'गुप्त जानकारी देने से खाता ख़तरे में पड़ सकता है।',
      'গোপন তথ্য দিলে অ্যাকাউন্ট ঝুঁকিতে পড়তে পারে।',
    ],
    [
      'A claimed identity is unverified.',
      'बताई गई पहचान सत्यापित नहीं है।',
      'দাবি করা পরিচয় যাচাই করা হয়নি।',
    ],
    [
      'Payment may be difficult to reverse.',
      'भुगतान वापस लेना कठिन हो सकता है।',
      'টাকা ফেরত পাওয়া কঠিন হতে পারে।',
    ],
    [
      'Promised rewards or earnings can be bait.',
      'इनाम या कमाई का वादा जाल हो सकता है।',
      'পুরস্কার বা আয়ের প্রতিশ্রুতি ফাঁদ হতে পারে।',
    ],
    [
      'The link destination has not been verified.',
      'लिंक का गंतव्य सत्यापित नहीं है।',
      'লিংকের গন্তব্য যাচাই করা হয়নি।',
    ],
  ];
  const leading = weights.reduce((best, w, i) => (w > weights[best] ? i : best), 0);
  const focus = indicators[priority >= 0 ? priority : leading];
  const explanation = focus
    ? rationale[contexts.indexOf(focus)][lang] + ' ' + result.explanation
    : result.explanation;
  const actions = indicators.map(
    (k) => instructions[k][['en', 'hi', 'bn'].indexOf(result.language)],
  );
  const first = priority >= 0 ? priority : leading;
  if (actions.length) actions.unshift(...actions.splice(first, 1));
  if (prediction) actions.unshift(...prediction.plan.map((i) => instructions[contexts[i]][lang]));
  let reputationStatus: Verdict = 'unknown';
  const host = url && publicHost(url);
  if (host && eligibleRoot(host) && reputation) {
    const deadline = AbortSignal.any([timed, AbortSignal.timeout(3000)]);
    try {
      reputationStatus = await bounded(deadline, () => reputation.lookup(host, deadline, user));
    } catch {
      reputationStatus = 'unavailable';
    }
  }
  // A confirmed full hash imposes a floor, never a second additive URL penalty.
  if (reputationStatus === 'listed' && assessment.score !== null && url) {
    const score = Math.max(80, assessment.score);
    const [label, , , reason] = rules[5];
    const i = assessment.evidence.findIndex((e) => e.label === label);
    const delta = score - assessment.score;
    if (i < 0) {
      assessment.highlights = [
        ...assessment.highlights,
        { start: 0, end: url.length, evidenceIndex: assessment.evidence.length },
      ];
      assessment.evidence = [...assessment.evidence, { label, reason, points: delta, match: url }];
      labels.push(label);
      actions.unshift(instructions.link[lang]);
    } else
      assessment.evidence = assessment.evidence.map((e, j) =>
        i === j ? { ...e, points: e.points + delta } : e,
      );
    assessment.score = score;
    assessment.severity = riskFor(score).severity;
    assessment.ruleVersion += '+sb-root.1';
    assessment.explanation = {
      en: 'Rules and a domain reputation match informed this estimate.',
      hi: 'यह अनुमान नियमों और डोमेन की प्रतिष्ठा पर आधारित है।',
      bn: 'নিয়ম ও ডোমেনের সুনামের তথ্য থেকে এই অনুমান করা হয়েছে।',
    }[result.language];
  }
  const explanationText = prediction
    ? [
        ...prediction.explanation.map((i) => rationale[contexts.indexOf(contexts[i])][lang]),
        result.explanation,
      ].join(' ')
    : explanation;
  return {
    ...assessment,
    explanation:
      reputationStatus === 'listed' && !prediction ? assessment.explanation : explanationText,
    structure: result.structuralIndicators.map((code) => ({
      code,
      reason: structuralReasons[code],
    })),
    method: prediction
      ? reputationStatus === 'listed'
        ? 'gemini+reputation'
        : 'gemini'
      : reputationStatus === 'listed'
        ? 'rules+reputation'
        : result.method === 'hybrid'
          ? 'hybrid'
          : priority >= 0
            ? 'ai-assisted'
            : 'rules',
    ai: {
      status: prediction ? 'scored' : result.method === 'hybrid' ? 'assisted' : status,
      ...(prediction
        ? { classification: prediction.classification, modelScore: prediction.result.score }
        : {}),
      priorityEvidence: priority >= 0 ? priority : null,
    },
    reputation: reputationStatus,
    undetected: rules.map(([name]) => name).filter((name) => !labels.includes(name)),
    confidence: result.status === 'Unavailable' ? 'insufficient' : 'limited',
    plan: [
      ...new Set([...actions, ...(indicators.includes('identity') ? [] : result.recommendations)]),
    ],
  };
}

// Legacy consent covers label ordering only. A contextual request never retries
// through that path and needs a separately approved server-side provider.
export async function analyzeScan(
  base: Result,
  data: z.infer<typeof scanBody>,
  signal: AbortSignal,
  labels?: AiProvider,
  contextual?: ContextProvider,
  reputation?: Reputation,
  user?: string,
  scorer?: Scorer,
) {
  const { input } = data;
  if (data.scoringConsent) {
    // This consent never falls through to a second Gemini call. Reputation
    // has independent consent and still runs after timeout or invalid output.
    const started = Date.now();
    let status = 'ineligible';
    let prediction: ReturnType<typeof verifyScore>;
    const url = input.kind === 'URL' ? input.text : undefined;
    if (scorer && user && base.score !== null && (!url || publicHost(url))) {
      const payload = scoringInput(base, input, data.scoringConsent === 'multi-score-v1');
      if (payload) {
        const timed = AbortSignal.any([signal, AbortSignal.timeout(scoringDeadlineMs)]);
        try {
          const output = await bounded(timed, () =>
            scorer.score(payload.document, timed, user, (value, rejected) => {
              prediction = verifyScore(base, input, payload, value, rejected);
              return !!prediction;
            }),
          );
          timed.throwIfAborted();
          prediction ??= verifyScore(base, input, payload, output);
          if (!prediction) {
            status = 'invalid_response';
            record('ai', 'invalid_response', started);
          }
        } catch {
          prediction = undefined;
          status = 'unavailable';
        }
      }
    }
    // Final disposition is independent of transport success and individual failovers.
    if (scorer) record('scoring', prediction ? 'assessment_accepted' : 'rules_fallback', started);
    const result = await assist(
      prediction?.result ?? base,
      false,
      undefined,
      signal,
      data.reputationConsent
        ? (reputation ?? { lookup: async () => 'unavailable' as const })
        : undefined,
      url,
      user,
      prediction,
    );
    if (data.scoringConsent === 'multi-score-v1') {
      if (!prediction)
        return { ...result, ai: { status: 'scoring_fallback', priorityEvidence: null } };
      return {
        ...result,
        method: result.reputation === 'listed' ? 'ai+reputation' : 'ai-scored',
        ruleVersion: result.ruleVersion.replace('+gemini.1', '+ai.1'),
        explanation: result.explanation.replace('Gemini', 'AI'),
      };
    }
    return prediction
      ? result
      : { ...result, ai: { status: 'scoring_fallback', reason: status, priorityEvidence: null } };
  }
  if (!data.contextConsent || input.kind === 'URL')
    return assist(
      base,
      !!data.aiConsent,
      labels && user
        ? { analyze: (context, token) => labels.analyze(context, token, user) }
        : labels,
      signal,
      data.reputationConsent && input.kind === 'URL'
        ? (reputation ?? { lookup: async () => 'unavailable' as const })
        : undefined,
      input.kind === 'URL' ? input.text : undefined,
      user,
    );
  const started = Date.now();
  const timed = AbortSignal.any([signal, AbortSignal.timeout(8000)]);
  let status = 'unavailable';
  if (contextual && base.score !== null && inflight < 2 && !timed.aborted) {
    inflight++;
    try {
      const prepared = prepare(input);
      const raw = await bounded(timed, () => contextual.review(prepared.document, timed));
      timed.throwIfAborted();
      const updated = reconcile(base, input, prepared, raw);
      if (updated) return assist(updated, false, undefined, signal);
      status = 'invalid_response';
      record('ai', 'invalid_response', started);
    } catch {
      status = 'unavailable';
    } finally {
      inflight--;
    }
  }
  const fallback = await assist(base, false, undefined, signal);
  return { ...fallback, ai: { status, priorityEvidence: null } };
}
