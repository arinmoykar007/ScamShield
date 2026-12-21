import mongoose from 'mongoose';
import { afterEach, expect, it, vi } from 'vitest';
import { run } from '../src/cli';
import { random } from '../src/core';
import { isolated } from './setup';

isolated('scamshield_production');
const env = {
  NODE_ENV: 'production',
  ORIGINS: 'https://site.example.invalid',
  SECURITY_KEY: random(),
  ORIGIN_SECRET: random(),
  MONGODB_URI:
    'mongodb+srv://fixture:' + random() + '@fixture.example.mongodb.net/scamshield_production',
};

afterEach(() => {
  vi.restoreAllMocks();
});

it('rejects bad configuration and unrecognized bootstrap options before connecting', async () => {
  const connect = vi.spyOn(mongoose, 'connect').mockResolvedValue(mongoose);
  await expect(run(['ping'], { ...env, SECURITY_KEY: 'invalid' })).rejects.toThrow(
    /configuration.*SECURITY_KEY/,
  );
  await expect(run(['bootstrap', '--check', '--confirm'], env)).rejects.toThrow(
    'command or production mode',
  );
  expect(connect).not.toHaveBeenCalled();
});

it('refuses pilot arguments in place of hidden input, development mode and non-private terminals before Atlas', async () => {
  const connect = vi.spyOn(mongoose, 'connect').mockResolvedValue(mongoose);
  await expect(run(['pilot', '--grant', 'extra'], env)).rejects.toThrow(
    'command or production mode',
  );
  await expect(
    run(['pilot', '--revoke'], {
      ...env,
      NODE_ENV: 'development',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/scamshield',
    }),
  ).rejects.toThrow('command or production mode');
  const terminal = await import('../src/auth/bootstrap');
  vi.spyOn(terminal, 'requirePrivateTerminal').mockImplementation(() => {
    throw new Error('no tty');
  });
  await expect(run(['pilot', '--grant'], env)).rejects.toThrow('CLI failed');
  expect(connect).not.toHaveBeenCalled();
});

it('uses verified TLS without index or collection creation and reads the isolated database', async () => {
  const connect = vi.spyOn(mongoose, 'connect').mockResolvedValue(mongoose);
  await run(['ping'], env);
  expect(connect.mock.calls[0][1]).toEqual({
    autoCreate: false,
    autoIndex: false,
    tls: true,
    tlsAllowInvalidCertificates: false,
    tlsAllowInvalidHostnames: false,
    serverSelectionTimeoutMS: 10000,
  });
});

it('keeps connection failures, nested driver errors and private input out of diagnostics', async () => {
  const connect = vi
    .spyOn(mongoose, 'connect')
    .mockRejectedValue(new Error(env.MONGODB_URI, { cause: { code: 18 } }));
  await expect(run(['ping'], env)).rejects.toThrow(
    /^CLI failed at Atlas connection .*\. MongoDB authentication failed$/,
  );
  connect.mockRejectedValue({ code: env.SECURITY_KEY, message: env.MONGODB_URI });
  await expect(run(['ping'], env)).rejects.toThrow(
    /^CLI failed at Atlas connection .*\. Check the indicated step\.$/,
  );
});

it('identifies readiness failures before the restricted read', async () => {
  vi.spyOn(mongoose, 'connect').mockResolvedValue(mongoose);
  vi.spyOn(mongoose.connection.db!, 'command').mockRejectedValueOnce(new Error(env.MONGODB_URI));
  await expect(run(['ping'], env)).rejects.toThrow(
    /^CLI failed at database readiness ping\. Check the indicated step\.$/,
  );
});
