import mongoose from 'mongoose';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import type { Config } from '../config';
import { digest, requireThat } from '../core';
import { AdminBootstrap, Audit, User } from '../database';
import { grantAdministrator } from './admin';
import { email, hash, newSecret, password, recoveryCodes, seal, step } from './security';

const target = 'scamshield_production';
export type Operator = {
  stage?(
    step:
      | 'database confirmation'
      | 'bootstrap guard and administrator read'
      | 'users index inspection'
      | 'credential and MFA enrollment'
      | 'atomic grant and audit (verify outcome before retrying)',
  ): void;
  ask(label: string): Promise<string>;
  display(value: string): void;
};

// Called only by the production CLI. Never import this flow into the web routes.
export async function bootstrapCheck(c: Config, io: Operator) {
  io.stage?.('database confirmation');
  requireThat(c.production && mongoose.connection.name === target, 403, 'wrong_database');
  requireThat(
    (await io.ask('Type the production database name to confirm')) === target,
    403,
    'not_confirmed',
  );
  io.stage?.('bootstrap guard and administrator read');
  requireThat(
    !(await AdminBootstrap.exists({ _id: 'first-admin' })) &&
      !(await User.exists({ role: 'admin' })),
    409,
    'already_initialized',
  );
  // A concurrent public registration must never be adopted or duplicated.
  io.stage?.('users index inspection');
  const indexes = await User.collection.indexes();
  requireThat(
    indexes.some(
      (i) =>
        i.unique &&
        !i.partialFilterExpression &&
        i.key.email === 1 &&
        Object.keys(i.key).length === 1,
    ),
    409,
    'email_index_required',
  );
}

export async function bootstrapFirst(c: Config, io: Operator) {
  await bootstrapCheck(c, io);
  io.stage?.('credential and MFA enrollment');
  const address = email.parse(await io.ask('Dedicated new sign-in email'));
  requireThat(email.parse(await io.ask('Repeat sign-in email')) === address, 400, 'email_mismatch');
  requireThat(!(await User.exists({ email: address })), 409, 'existing_account');
  const pass = password.parse(await io.ask('New password (15-128 characters)'));
  requireThat((await io.ask('Repeat password')) === pass, 400, 'password_mismatch');
  const user = new User({
    email: address,
    name: 'Administrator',
    passwordHash: await hash(pass),
    verified: false,
    operatorEstablished: true,
  });
  const seed = newSecret();
  const expires = Date.now() + 300000;
  io.display(
    'Add ScamShield manually in your authenticator (time-based, SHA1, 6 digits, 30 seconds).\n' +
      seed,
  );
  const code = await io.ask('Current six-digit code within five minutes');
  requireThat(Date.now() < expires && /^\d{6}$/.test(code), 400, 'invalid_code');
  user.lastStep = step(user, seed, code);
  user.totp = seal(seed, c.key, user.id);
  const codes = recoveryCodes();
  user.recovery = codes.map(digest);
  io.display(
    'Save these eight single-use recovery codes privately before confirming.\n' + codes.join('\n'),
  );
  requireThat(
    (await io.ask('Type CREATE ADMIN to commit')) === 'CREATE ADMIN',
    403,
    'not_confirmed',
  );
  io.display('Committing. Wait for the result.');
  // No external prompts or secret generation inside a retriable transaction.
  io.stage?.('atomic grant and audit (verify outcome before retrying)');
  await mongoose.connection.transaction(
    async (session) => {
      await user.save({ session });
      await new Audit({ actor: user._id, target: user._id, action: 'totp.enabled' }).save({
        session,
      });
      await grantAdministrator(session, user);
    },
    { writeConcern: { w: 'majority' }, readConcern: { level: 'snapshot' } },
  );
}

export function requirePrivateTerminal(c: Config) {
  const { stdin, stdout, stderr } = process;
  requireThat(
    c.production &&
      stdin.isTTY &&
      stdout.isTTY &&
      stderr.isTTY &&
      stdout.columns >= 60 &&
      stdout.rows >= 16,
    403,
    'private_terminal_required',
  );
}

export async function bootstrapTerminal(
  c: Config,
  mode: '--check' | '--confirm',
  stage: Operator['stage'],
) {
  const operation = mode === '--check' ? bootstrapCheck : bootstrapFirst;
  await privateTerminal(c, (io) => operation(c, { ...io, stage }));
  process.stdout.write(
    mode === '--check'
      ? 'Read-only bootstrap prerequisites passed. No account created.\n'
      : 'Initial administrator provisioned. Sign in with a new authenticator code.\n',
  );
}

export async function privateTerminal(c: Config, run: (io: Operator) => Promise<void>) {
  requirePrivateTerminal(c);
  const { stdin, stdout } = process;
  // Suppress readline's echo, editing redraws and history. Display setup material
  // only on the interactive alternate screen, never through the application logger.
  const rl = createInterface({
    input: stdin,
    terminal: true,
    historySize: 0,
    output: new Writable({
      write(_chunk, _encoding, done) {
        done();
      },
    }),
  });
  const controller = new AbortController();
  rl.on('SIGINT', () => controller.abort());
  rl.on('close', () => controller.abort());
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(15 * 60 * 1000)]);
  stdout.write(
    '\x1b[?1049h\x1b[2J\x1b[HPrivate setup. Input hidden. Ctrl+C cancels before commit.\n',
  );
  try {
    await run({
      async ask(label) {
        stdout.write(label + ' > ');
        const answer = await rl.question('', { signal });
        stdout.write('\n');
        return answer;
      },
      display(value) {
        stdout.write('\x1b[2J\x1b[H' + value + '\n');
      },
    });
  } finally {
    rl.close();
    stdout.write('\x1b[2J\x1b[H\x1b[?1049l');
  }
}
