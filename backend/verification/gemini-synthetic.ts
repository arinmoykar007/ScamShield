// Local professional evaluation only. No HTTP handler, stdin, file or arbitrary text input.
import mongoose from 'mongoose';
import { configuration } from '../src/config';
import { gemini } from '../src/scans/assist';
import { evaluate, scanBody } from '../src/scans/engine';
import { day, reserve } from '../src/scans/providers';
import { scoringInput, verifyScore, type Rejection } from '../src/scans/scoring';

const fixtures = {
  delivery:
    'Your parcel will be delivered tomorrow between 10 AM and 2 PM. No additional payment is required.',
  recruitment:
    'Congratulations! You have been selected for a remote position. To reserve your placement, transfer a refundable onboarding deposit of Rs. 2,500 today. Your appointment letter will be issued after payment.',
} as const;

export function syntheticPlan(env: NodeJS.ProcessEnv, args: string[]) {
  const [approval, name] = args;
  const model = 'gemini-3.1-flash-lite';
  if (
    env.NODE_ENV !== 'development' ||
    env.RENDER ||
    env.VERCEL ||
    env.GEMINI_SCORING_MODE !== 'synthetic-only' ||
    env.GEMINI_ENABLED !== 'false' ||
    env.GEMINI_MODEL !== model ||
    !env.GEMINI_API_KEY ||
    env.GEMINI_API_KEY.trim().length < 12 ||
    args.length !== 2 ||
    approval !== '--approved-synthetic' ||
    (name !== 'delivery' && name !== 'recruitment')
  )
    throw Error('Synthetic evaluation unavailable');
  const { uri } = configuration(env);
  const daily = Number(env.GEMINI_DAILY_LIMIT ?? 20);
  if (
    new URL(uri).pathname !== '/scamshield' ||
    !Number.isInteger(daily) ||
    daily < 1 ||
    daily > 20
  )
    throw Error('Invalid development configuration');
  const data = scanBody.parse({ input: { kind: 'Message', text: fixtures[name] }, language: 'en' });
  const base = evaluate(data, 'synthetic', 0);
  const payload = scoringInput(base, data.input, true);
  if (!payload) throw Error('Ineligible fixture');
  const adapter = gemini({ apiKey: env.GEMINI_API_KEY, model, daily });
  return {
    uri,
    async run() {
      // One reservation per fixed example per Pacific day, including failed attempts.
      // The shared adapter also charges the existing development daily budget.
      await reserve('synthetic:' + day.format(Date.now()) + ':' + name, 1);
      let http: number | undefined, rejection: Rejection | undefined;
      const start = Date.now();
      const raw = await adapter
        .score(payload.document, AbortSignal.timeout(10000), 'synthetic', undefined, (receipt) => {
          http = receipt.http;
        })
        .catch(() => undefined);
      const accepted =
        raw === undefined
          ? undefined
          : verifyScore(base, data.input, payload, raw, (reason) => {
              rejection = reason;
            });
      return {
        name,
        http,
        ms: Date.now() - start,
        rules: base.score,
        accepted: !!accepted,
        rejection: raw === undefined ? 'unavailable' : rejection,
        final: accepted?.result.score ?? base.score,
      };
    },
  };
}

async function main() {
  const plan = syntheticPlan(process.env, process.argv.slice(2));
  await mongoose.connect(plan.uri, {
    autoCreate: false,
    autoIndex: false,
    serverSelectionTimeoutMS: 8000,
  });
  try {
    console.log(await plan.run());
  } finally {
    await mongoose.disconnect();
  }
}
if (require.main === module) {
  main().catch(() => {
    console.error('Synthetic evaluation stopped. Check approval, local configuration and budget.');
    process.exitCode = 1;
  });
}
