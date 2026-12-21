import mongoose from 'mongoose';
import type { Config } from '../config';
import { digest, loginEligible, objectId, requireThat } from '../core';
import { Audit, User, type Account } from '../database';
import { invalidateInSession } from './accounts';
import type { Operator } from './bootstrap';
import { email, newSecret, open, password, recoveryCodes, seal, step, verify } from './security';

async function passwordProof(io: Operator, user: Account, label: string) {
  const pass = password.parse(await io.ask(label + ' password'));
  requireThat(await verify(pass, user.passwordHash), 401, 'invalid_proof');
}

async function currentStep(io: Operator, user: Account, secret: string, label: string) {
  const code = await io.ask(label + ' fresh six-digit authenticator code');
  requireThat(/^\d{6}$/.test(code), 401, 'invalid_proof');
  const current = step(user, secret, code);
  requireThat(current > user.lastStep, 401, 'invalid_proof');
  return current;
}

// Production operator CLI only. The owner must control both accounts personally.
// No grant derives from the email identifier or the Groq allowlist alone.
export async function pilot(c: Config, mode: '--grant' | '--revoke', io: Operator) {
  const target = 'scamshield_production';
  requireThat(c.production && mongoose.connection.name === target, 403, 'wrong_database');
  requireThat((await io.ask('Confirm production database name')) === target, 403, 'not_confirmed');
  const admin = await User.findOne({
    email: email.parse(await io.ask('Administrator sign-in email')),
    role: 'admin',
  });
  requireThat(admin && loginEligible(admin) && admin.totp, 403, 'pilot_ineligible');
  await passwordProof(io, admin, 'Administrator');
  const adminSecret = open(admin.totp, c.key, admin.id);
  const id = objectId.parse(await io.ask('Independently checked member ID'));
  const member = await User.findOne({
    _id: id,
    role: 'user',
    email: email.parse(await io.ask('Member sign-in email')),
  });
  requireThat(member, 403, 'pilot_ineligible');
  const grant = mode === '--grant';
  let enrollment: { totp: string; recovery: string[] } | undefined;
  let lastStep = member.lastStep;
  if (grant) {
    requireThat(
      !member.suspended &&
        !member.verified &&
        !member.operatorEstablished &&
        member.groqPilotEpoch !== member.epoch,
      403,
      'pilot_ineligible',
    );
    await passwordProof(io, member, 'Member');
    requireThat(
      (await io.ask(
        'After independent ownership and adult checks type I OWN THIS ACCOUNT AND AM 18+',
      )) === 'I OWN THIS ACCOUNT AND AM 18+',
      403,
      'not_confirmed',
    );
    if (member.totp) {
      lastStep = await currentStep(io, member, open(member.totp, c.key, id), 'Member');
    } else {
      const secret = newSecret();
      const expires = Date.now() + 300000;
      io.display('Add a separate member authenticator (SHA1, six digits, 30 seconds).\n' + secret);
      lastStep = await currentStep(io, member, secret, 'Member');
      requireThat(Date.now() < expires, 400, 'invalid_code');
      const codes = recoveryCodes();
      enrollment = { totp: seal(secret, c.key, id), recovery: codes.map(digest) };
      io.display(
        'Save these member recovery codes privately before approval.\n' + codes.join('\n'),
      );
    }
  } else {
    // Revocation must not depend on member cooperation or an active provider.
    requireThat(member.groqPilotEpoch != null, 403, 'pilot_ineligible');
  }
  const confirmation = grant ? 'GRANT GROQ' : 'REVOKE GROQ';
  requireThat(
    (await io.ask('Type ' + confirmation + ' to approve')) === confirmation,
    403,
    'not_confirmed',
  );
  const adminStep = await currentStep(io, admin, adminSecret, 'Administrator');
  const action = grant ? 'pilot.groq.granted' : 'pilot.groq.revoked';
  await mongoose.connection.transaction(
    async (session) => {
      // Consume the operator proof atomically with the grant and audit.
      const proof = await User.updateOne(
        {
          _id: admin._id,
          role: 'admin',
          suspended: false,
          epoch: admin.epoch,
          totp: admin.totp,
          lastStep: { $lt: adminStep },
        },
        { $set: { lastStep: adminStep } },
        { session },
      );
      requireThat(proof.modifiedCount === 1, 401, 'invalid_proof');
      const current = {
        _id: member._id,
        role: 'user' as const,
        epoch: member.epoch,
        groqPilotEpoch: member.groqPilotEpoch ?? { $exists: false },
      };
      if (grant) {
        requireThat(
          await User.exists({ ...current, lastStep: member.lastStep }).session(session),
          409,
          'stale_account',
        );
        await invalidateInSession(
          session,
          member,
          { groqPilotEpoch: member.epoch + 1, lastStep, ...enrollment },
          action,
          admin._id,
        );
        if (enrollment)
          await new Audit({ actor: admin._id, target: member._id, action: 'totp.enabled' }).save({
            session,
          });
      } else {
        const revoked = await User.updateOne(
          current,
          { $unset: { groqPilotEpoch: 1 } },
          { session },
        );
        requireThat(revoked.modifiedCount === 1, 409, 'stale_account');
        await new Audit({ actor: admin._id, target: member._id, action }).save({ session });
      }
    },
    { writeConcern: { w: 'majority' }, readConcern: { level: 'snapshot' } },
  );
}
