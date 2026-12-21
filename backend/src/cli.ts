import mongoose from 'mongoose';
import { startupDiagnostic } from './startup';

class CliFailure extends Error {}

const hints = new Map<unknown, string>([
  [
    'private_terminal_required',
    'Use a private interactive terminal at least 60 columns by 16 rows.',
  ],
  ['wrong_database', 'Expected scamshield_production. Stop and check the target.'],
  ['not_confirmed', 'Confirmation declined or mismatched.'],
  ['already_initialized', 'An administrator or bootstrap marker exists. Stop.'],
  ['email_index_required', 'A unique users.email index is required.'],
  ['existing_account', 'Use an unused dedicated email.'],
  ['email_mismatch', 'Email confirmation did not match.'],
  ['password_mismatch', 'Password confirmation did not match.'],
  ['invalid_proof', 'Authenticator verification failed. Check device time.'],
  ['invalid_code', 'Invalid or expired enrollment code.'],
  ['pilot_ineligible', 'Check the member, grant state and administrator eligibility.'],
  ['stale_account', 'Account changed. Recheck eligibility before retrying.'],
  ['ABORT_ERR', 'Input cancelled or timed out.'],
]);

function diagnostic(error: unknown) {
  const reason = startupDiagnostic(error);
  if (reason !== 'unknown') return reason;
  if (error && typeof error === 'object') {
    if ('code' in error && hints.has(error.code)) return hints.get(error.code);
    if ('name' in error && error.name === 'ZodError')
      return 'Check email and password requirements.';
  }
  return 'Check the indicated step.';
}

export async function run(args: string[], env: NodeJS.ProcessEnv) {
  let stage = 'CLI module loading';
  try {
    const { configuration } = await import('./config');
    const { ready } = await import('./database');
    stage = 'configuration';
    const c = configuration(env);
    const [task, option] = args;
    stage = 'command or production mode';
    const connectAtlas = async () => {
      stage = 'Atlas connection (DNS, network, TLS or authentication)';
      await mongoose.connect(c.uri, {
        autoCreate: false,
        autoIndex: false,
        tls: true,
        tlsAllowInvalidCertificates: false,
        tlsAllowInvalidHostnames: false,
        serverSelectionTimeoutMS: 10000,
      });
      stage = 'database readiness ping';
      if (!(await ready())) throw Error();
    };
    if (task === 'pilot') {
      if (!c.production || args.length !== 2 || (option !== '--grant' && option !== '--revoke'))
        throw Error();
      const { requirePrivateTerminal, privateTerminal } = await import('./auth/bootstrap');
      const { pilot } = await import('./auth/pilot');
      requirePrivateTerminal(c);
      await connectAtlas();
      stage = 'Groq pilot authorization (check audit before retrying)';
      await privateTerminal(c, (io) => pilot(c, option, io));
      console.log(
        option === '--grant'
          ? 'Groq pilot granted. Sign in again with MFA.'
          : 'Groq pilot revoked. MFA retained.',
      );
      return;
    }
    if (task === 'bootstrap') {
      if (!c.production || args.length !== 2 || (option !== '--confirm' && option !== '--check'))
        throw Error();
      stage = 'bootstrap module loading';
      const { requirePrivateTerminal, bootstrapTerminal } = await import('./auth/bootstrap');
      stage = 'private terminal';
      requirePrivateTerminal(c);
      await connectAtlas();
      stage = 'terminal setup';
      await bootstrapTerminal(c, option, (step) => {
        stage = step;
      });
      return;
    }
    if (task === 'ping') {
      stage = 'Atlas URI validation';
      if (
        !/^mongodb\+srv:\/\/[^/]+@([a-z0-9-]+\.)+mongodb\.net\/scamshield(?:_production)?(?:\?|$)/i.test(
          c.uri,
        )
      )
        throw Error();

      await connectAtlas();
      stage = 'restricted users read';
      await mongoose.connection
        .db!.collection('users')
        .findOne({}, { projection: { _id: 1 }, maxTimeMS: 4000 });
      console.log('Atlas ping and restricted database read passed');
      return;
    }
    if (task === 'provision' && args[2] === '--confirm') {
      stage = 'administrator provisioning';
      const { provision } = await import('./auth/admin');
      await mongoose.connect(c.uri);
      await provision(option);
      console.log('Administrator provisioned');
      return;
    }
    if (
      task === 'seed' &&
      !c.production &&
      /^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/scamshield$/.test(c.uri)
    ) {
      stage = 'local seed';
      await mongoose.connect(c.uri);
      const { seedLessons } = await import('./member/learning');
      const { RuleSet } = await import('./database');
      const { release } = await import('./scans/engine');
      const { rules } = await import('../../frontend/src/features/scans/analysis');
      const { digest } = await import('./core');
      const indicators = rules.map(([label, points, re]) => ({
        label,
        points,
        pattern: re.toString(),
      }));
      await RuleSet.createIndexes();
      await RuleSet.updateOne(
        { release },
        { $setOnInsert: { indicators, digest: digest(JSON.stringify(indicators)) } },
        { upsert: true, runValidators: true },
      );
      await seedLessons();
      console.log('Local rule and learning fixtures ready');
      return;
    }
    throw Error();
  } catch (error) {
    throw new CliFailure('CLI failed at ' + stage + '. ' + diagnostic(error));
  }
}

if (require.main === module) {
  run(process.argv.slice(2), process.env)
    .catch((error: Error) => {
      console.error(error instanceof CliFailure ? error.message : 'CLI failed unexpectedly.');
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect())
    .catch(() => {
      console.error('CLI database disconnect failed.');
      process.exitCode = 1;
    });
}
