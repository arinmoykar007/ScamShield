import type { Account } from '../database';

// No trusted age/region verifier is configured. Never source this from HTTP input.
type Assurance = {
  adultConfirmed: true;
  country: 'IN';
  policy: string;
  binding: string;
  validUntil: number;
};
export function groqAuthorization(user: Account, proof?: Assurance, now = Date.now()) {
  if (user.role !== 'user' || user.suspended) return false;
  if (!user.verified && user.totp && user.groqPilotEpoch === user.epoch) return true;
  const g = user.groqGrant;
  if (!proof || !g || !user.googleSubject) return false;
  const end = g.expiresAt.getTime();
  return (
    proof.adultConfirmed === true &&
    proof.country === 'IN' &&
    g.country === proof.country &&
    g.policy === proof.policy &&
    g.epoch === user.epoch &&
    g.binding === user.googleSubject &&
    proof.binding === g.binding &&
    g.issuedAt.getTime() <= now &&
    now < end &&
    end <= g.issuedAt.getTime() + 30 * 86400000 &&
    end <= g.proofUntil.getTime() &&
    now < proof.validUntil
  );
}
