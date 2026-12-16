import type { Role } from '../routes/manifest';
export type Session =
  | { stage: 'guest' | 'challenge' }
  | { stage: 'active'; role: Role; until: number; duration: number };
export const guest: Session = { stage: 'guest' };
export const demos = { user: 'user@example.invalid', admin: 'admin@example.invalid' };
export interface AuthService {
  login(email: string, password: string): Promise<'user' | 'challenge'>;
  register(): Promise<'user'>;
  verify(code: string): Promise<boolean>;
  recover(): Promise<void>;
  reset(password: string): Promise<boolean>;
}
export function active(role: Role, remember = false): Session {
  const duration = (remember ? 60 : 15) * 60000;
  return { stage: 'active', role, duration, until: Date.now() + duration };
}
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 350));
// Local simulation only. Nothing is persisted or transmitted.
export function createDemoService(): AuthService {
  let resetUntil = 0,
    attempts = 0,
    blockedUntil = 0;
  return {
    async login(email, password) {
      await pause();
      if (blockedUntil > Date.now()) throw Error('Too many attempts. Please wait a minute.');
      if (!navigator.onLine)
        throw Error('Connection unavailable. Check your connection and try again.');
      const id = email.trim().toLowerCase();
      if (!password || !(id === demos.user || id === demos.admin)) {
        if (++attempts >= 5) {
          blockedUntil = Date.now() + 60000;
          attempts = 0;
        }
        throw Error('Email or password is incorrect. Use a fictional demo account.');
      }
      attempts = 0;
      return id === demos.admin ? 'challenge' : 'user';
    },
    async register() {
      await pause();
      return 'user';
    },
    async verify(code) {
      await pause();
      return code === '123456';
    },
    async recover() {
      await pause();
      resetUntil = Date.now() + 10 * 60000;
    },
    async reset(password) {
      await pause();
      if (password.length < 12 || Date.now() >= resetUntil) return false;
      resetUntil = 0;
      return true;
    },
  };
}
