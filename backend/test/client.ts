import { vi, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { origin, config } from './setup';
import { random } from '../src/core';
export const password = 'fictional test only ' + random();
export const mailConfig = { ...config, resend: { apiKey: random(), from: 'test@example.invalid' } };
export function client() {
  const letters: string[] = [];
  const app = createApp(mailConfig, {
    async send(letter) {
      letters.push(letter.token);
    },
  });
  const email = random().slice(0, 12) + '@example.invalid';
  const signup = { email, password, confirmPassword: password, name: 'Test', acceptedTerms: true };
  const post = (url: string, body: object = {}, cookie = '', csrf = '') =>
    request(app)
      .post('/api/v1/' + url)
      .set('Origin', origin)
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrf)
      .send(body);
  const get = (url: string, cookie = '') =>
    request(app)
      .get('/api/v1/' + url)
      .set('Cookie', cookie);
  async function register() {
    const initial = session(await post('auth/register', signup).expect(200));
    await initial.post('auth/logout').expect(204);
    await post('auth/resend', { email }).expect(202);
    await vi.waitFor(() => expect(letters).toHaveLength(1));
    await post('auth/verify', { code: letters[0], password }).expect(204);
  }
  function session(res: request.Response) {
    const cookie = res.headers['set-cookie'][0].split(';')[0];
    const csrf = res.body.csrfToken;
    return {
      cookie,
      csrf,
      id: res.body.id as string,
      stage: res.body.stage as string,
      get: (url: string) => get(url, cookie),
      post: (url: string, body: object = {}) => post(url, body, cookie, csrf),
      patch: (url: string, body: object) =>
        request(app)
          .patch('/api/v1/' + url)
          .set('Origin', origin)
          .set('Cookie', cookie)
          .set('X-CSRF-Token', csrf)
          .send(body),
      revoke: (id: string) =>
        request(app)
          .delete('/api/v1/auth/sessions/' + id)
          .set('Origin', origin)
          .set('Cookie', cookie)
          .set('X-CSRF-Token', csrf),
    };
  }
  async function login(pass = password) {
    return session(await post('auth/login', { email, password: pass }).expect(200));
  }
  return { app, email, signup, post, get, letters, register, session, login };
}
