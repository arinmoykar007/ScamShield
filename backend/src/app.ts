import { profileRoutes } from './member/profile';
import { scanRoutes } from './scans/routes';
import { sessionRoutes } from './auth/sessions';
import { accountRoutes } from './auth/accounts';
import { adminRoutes } from './auth/admin';
import { mailer, type Mailer } from './auth/security';
import { base, finish } from './core';
import type { Config } from './config';
export function createApp(
  config: Config,
  delivery: Mailer | undefined = mailer(config.production),
) {
  const { app, api } = base(config);
  sessionRoutes(api);
  accountRoutes(api, delivery);
  adminRoutes(api);
  profileRoutes(api);
  scanRoutes(api);
  return finish(app);
}
