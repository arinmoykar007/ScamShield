// Operator terminal only. Outside the server build and never imported by the API.
import mongoose from 'mongoose';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { configuration } from './src/config';
import { objectId } from './src/core';
import { User } from './src/database';
import { invalidate } from './src/auth/accounts';
import { email, hash, password } from './src/auth/security';

export async function recoverOwner(id: string, address: string, replacement: string) {
  if (process.env.NODE_ENV !== 'development') throw Error();
  const user = await User.findOne({
    _id: objectId.parse(id),
    email: email.parse(address),
    verified: false,
    suspended: false,
    role: 'user',
    totp: null,
  });
  if (!user) throw new RecoveryError('No eligible account matches. Check the ID and email. Only unverified, unsuspended members without MFA are eligible.');
  await invalidate(
    user,
    { passwordHash: await hash(password.parse(replacement)) },
    'password.owner-recovery.cli',
  );
}

class RecoveryError extends Error {}

async function collectInput() {
  const { stdin, stdout } = process;
  const wasRaw = stdin.isRaw;
  const abort = new AbortController();
  const cancel = () => abort.abort();
  process.once('SIGINT', cancel);
  // Use the terminal's normal line input for visible fields, including Windows paste.
  const visible = createInterface({ input: stdin, output: stdout, terminal: false });
  const options = { signal: abort.signal };
  visible.once('close', cancel);
  try {
    let id: string;
    for (;;) {
      id = (await visible.question('Approved member ID: ', options)).trim().toLowerCase();
      if (objectId.safeParse(id).success) break;
      console.error('Enter the 24 hexadecimal characters of the member ID, without quotes.');
    }
    let address: string;
    for (;;) {
      const result = email.safeParse(await visible.question('Registered email: ', options));
      if (result.success) {
        address = result.data;
        break;
      }
      console.error('Enter a valid registered email address.');
    }
    visible.off('close', cancel);
    visible.close();

    // Keep readline editing and Enter handling, but never echo or retain secret input.
    const hidden = createInterface({
      input: stdin,
      output: new Writable({ write(_chunk, _encoding, done) { done(); } }),
      terminal: true,
      historySize: 0,
    });
    hidden.once('SIGINT', cancel);
    hidden.once('close', cancel);
    async function secret(label: string) {
      stdout.write(label + ' (hidden): ');
      try {
        return await hidden.question(label, options);
      } finally {
        stdout.write('\n');
      }
    }
    try {
      for (;;) {
        const replacement = await secret('New password');
        if (!password.safeParse(replacement).success) {
          console.error('Use 15 to 128 characters. Try again.');
          continue;
        }
        if (replacement === await secret('Confirm new password')) return { id, address, replacement };
        console.error('Passwords do not match. Enter both passwords again.');
      }
    } finally {
      hidden.close();
    }
  } catch (error) {
    if (abort.signal.aborted) throw new RecoveryError('Recovery cancelled. No changes made.');
    throw error;
  } finally {
    visible.close();
    process.off('SIGINT', cancel);
    if (stdin.isRaw !== wasRaw) stdin.setRawMode(wasRaw);
    stdin.pause();
  }
}

async function main() {
  if (process.argv.length !== 3 || process.argv[2] !== '--confirm')
    throw new RecoveryError('Run owner-recovery.ts with --confirm only. Enter details at the prompts.');
  if (!process.stdin.isTTY || !process.stdout.isTTY)
    throw new RecoveryError('Use an interactive PowerShell terminal without pipes or redirection.');
  if (process.env.NODE_ENV !== 'development')
    throw new RecoveryError('Owner recovery requires an authorized development environment.');
  let c;
  try {
    c = configuration(process.env);
  } catch {
    throw new RecoveryError('Invalid backend configuration. Check the private development settings.');
  }
  console.log('Enter one field at a time. Press Enter after each field or Ctrl+C to cancel.');
  const { id, address, replacement } = await collectInput();
  console.log('Checking the account and applying the authorized change...');
  try {
    await mongoose.connect(c.uri, {
      dbName: 'scamshield',
      autoIndex: false,
      autoCreate: false,
      serverSelectionTimeoutMS: 8000,
    }).catch(() => {
      throw new RecoveryError('Database connection failed. Check connectivity and authorized database access.');
    });
    await recoverOwner(id, address, replacement);
    console.log('Password replaced. Sign in again.');
  } finally {
    await mongoose.disconnect();
  }
}
if (require.main === module)
  void main().catch((error: unknown) => {
    console.error(error instanceof RecoveryError ? error.message : 'Recovery could not be confirmed. Check database permissions and account status before retrying.');
    process.exitCode = 1;
  });
