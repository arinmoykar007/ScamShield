import { recent } from '../scans/providers';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { action, read } from './actions';
import { Policy, singleton } from './governance';
import { Audit, User, Scan, ready } from '../database';
import { Progress } from '../member/learning';
import { Ticket, Report, live } from '../member/records';
import { parseInput, type Routes } from '../core';
import { pool } from '../scans/pool';
const settings = z.strictObject({ aiEnabled: z.boolean(), reportsEnabled: z.boolean() });
const period = z.strictObject({ rangeDays: z.enum(['7', '30']).default('7') });
const deadline = { maxTimeMS: 4000 };
export function operations(api: Routes) {
  read(api, 'overview', 'operations.read', async (_req, res) => {
    const [users, scans, pendingReports, openTickets] = await Promise.all([
      User.countDocuments().maxTimeMS(4000),
      Scan.countDocuments(live()).maxTimeMS(4000),
      Report.countDocuments({ ...live(), status: 'pending' }).maxTimeMS(4000),
      Ticket.countDocuments({ ...live(), status: 'open' }).maxTimeMS(4000),
    ]);
    res.json({ users, scans, pendingReports, openTickets });
  });
  read(api, 'analytics', 'operations.read', async (req, res) => {
    const { rangeDays } = parseInput(period, req.query);
    const since = new Date(Date.now() - Number(rangeDays) * 86400000);
    const match = { ...live(), createdAt: { $gte: since } };
    const [scans, reports, activity, learning] = await Promise.all([
      Scan.aggregate([
        { $match: match },
        {
          $facet: {
            risk: [{ $group: { _id: '$severity', count: { $sum: 1 } } }],
            scanner: [{ $group: { _id: '$kind', count: { $sum: 1 } } }],
            daily: [
              {
                $group: {
                  _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                  count: { $sum: 1 },
                },
              },
              { $sort: { _id: 1 } },
            ],
          },
        },
      ]).option(deadline),
      Report.aggregate([
        { $match: match },
        { $group: { _id: { category: '$category', status: '$status' }, count: { $sum: 1 } } },
        { $limit: 50 },
      ]).option(deadline),
      Audit.aggregate([
        { $match: { ...match, action: 'login' } },
        { $group: { _id: '$actor', count: { $sum: 1 } } },
        { $group: { _id: null, activeUsers: { $sum: 1 }, logins: { $sum: '$count' } } },
        { $project: { _id: 0 } },
      ]).option(deadline),
      Progress.aggregate([
        { $match: { done: { $gte: since } } },
        { $group: { _id: null, completed: { $sum: 1 }, averageScore: { $avg: '$score' } } },
        { $project: { _id: 0 } },
      ]).option(deadline),
    ]);
    res.json({
      rangeDays: Number(rangeDays),
      scans: scans[0],
      reports,
      activity: activity[0] ?? { activeUsers: 0, logins: 0 },
      learning: learning[0] ?? { completed: 0, averageScore: null },
    });
  });
  read(api, 'health', 'operations.read', async (_req, res) => {
    const database = await ready();
    const p = database ? await Policy.findOne(singleton) : null;
    const configured = !!(api.c.gemini || api.c.groq || api.c.openrouter);
    const ai =
      p?.aiEnabled === false || !configured ? undefined : (recent('scoring') ?? recent('ai'));
    const providers = await pool(api.c).health(p?.aiEnabled !== false, database);
    const ocr = api.c.ocrEnabled === false ? undefined : recent('ocr');
    const reputation = api.c.safeBrowsing ? recent('reputation') : undefined;
    res.json({
      database,
      providers,
      latency: { ai: ai?.latencyMs, ocr: ocr?.latencyMs, reputation: reputation?.latencyMs },
      uptimeSeconds: Math.floor(process.uptime()),
      ai:
        p?.aiEnabled === false
          ? 'disabled'
          : configured
            ? (ai?.state ?? 'configured_unprobed')
            : 'unconfigured',
      email: api.c.resend
        ? 'configured_unprobed'
        : api.c.production
          ? 'unconfigured'
          : 'development',
      ocr:
        api.c.ocrEnabled === false
          ? 'disabled'
          : existsSync(join(__dirname, '../scans/ocr-worker.cjs'))
            ? (ocr?.state ?? 'configured_unprobed')
            : 'unavailable',
      reputation: api.c.safeBrowsing
        ? (reputation?.state ?? 'configured_unprobed')
        : 'unconfigured',
      checkedAt: Date.now(),
    });
  });
  read(api, 'settings', 'operations.read', async (_req, res) => {
    const p = await Policy.findOne(singleton);
    res.json({ aiEnabled: p?.aiEnabled ?? true, reportsEnabled: p?.reportsEnabled ?? true });
  });
  action(
    api,
    'settings',
    'settings.manage',
    'settings.update',
    settings,
    async ({ change, session }) => {
      const row = await Policy.findOneAndUpdate(
        singleton,
        { $set: change },
        { session, upsert: true, returnDocument: 'after' },
      );
      return { target: row!._id };
    },
  );
}
