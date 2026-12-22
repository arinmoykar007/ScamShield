import { management } from './admin/management';
import { operations } from './admin/operations';
import { governance } from './admin/governance';
import { historyRoutes } from './scans/history';
import { communityRoutes } from './member/community';
import { learningRoutes } from './member/learning';
import { inboxRoutes } from './member/inbox';
import { profileRoutes } from './member/profile';
import { scanRoutes } from './scans/routes';
import { sessionRoutes } from './auth/sessions';
import { accountRoutes } from './auth/accounts';
import { googleRoutes } from './auth/google';
import { adminRoutes } from './auth/admin';
import { mailer, type Mailer } from './auth/security';
import { base, finish } from './core';
import type { Config } from './config';
export function createApp(
  config: Config,
  delivery: Mailer | undefined = mailer(config.production, config.resend),
) {
  const { app, api } = base(config);
  sessionRoutes(api);
  accountRoutes(api, delivery);
  googleRoutes(api);
  adminRoutes(api);
  management(api, delivery);
  governance(api);
  operations(api);
  profileRoutes(api);
  scanRoutes(api);
  historyRoutes(api);
  communityRoutes(api);
  learningRoutes(api);
  inboxRoutes(api);
  return finish(app);
}
