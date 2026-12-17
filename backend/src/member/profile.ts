import { z } from 'zod';
import mongoose from 'mongoose';
import { proof, code } from '../auth/security';
import { cookie, limit } from '../core';
import { Progress } from './learning';
import { Report, Post, Notice, Ticket, live } from './records';
import { Token, Session, Scan, User, type Account } from '../database';
import { authenticated, parseInput, requireThat, state, type Routes } from '../core';

const profile = z
  .strictObject({
    name: z.string().trim().min(1).max(100),
    first: z.string().trim().max(60),
    last: z.string().trim().max(60),
    phone: z.string().regex(/^(?:\+?[0-9 ()-]{6,25})?$/),
  })
  .partial();
function publicProfile({ name, first, last, email, phone }: Account) {
  return { name, first, last, email, phone };
}
const languages = ['English', 'Hindi', 'Bengali'] as const;
const choices = z
  .array(z.boolean())
  .length(8)
  .refine((values) => values[7] === true);
const flag = z.boolean();
export const preferences = z.strictObject({
  siteLanguage: z.enum(['en', 'hi', 'bn']),
  history: flag,
  retain: z.literal(false),
  mask: flag,
  recommend: flag,
  analytics: flag,
  retention: z.enum(['Session only', '30 days', '90 days']),
  web: choices,
  email: choices,
  supportEmail: flag,
  digest: z.enum(['Weekly', 'Daily', 'Off']),
  quiet: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d – ([01]\d|2[0-3]):[0-5]\d$/),
  zone: z.enum(['Asia/Kolkata', 'Asia/Dhaka', 'UTC']),
  country: z.enum(['India', 'Bangladesh', 'Other']),
  format: z.enum(['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']),
  explanation: z.enum(['Website language', ...languages]),
  compact: flag,
  focus: flag,
  motion: flag,
  contrast: flag,
  size: z.enum(['Default', 'Large']),
  scanner: z.enum(['Show selection', 'Message', 'Email', 'Screenshot', 'URL']),
  detail: z.enum(['Overview', 'Detailed analysis']),
  language: z.enum(['Use language preference', ...languages]),
  formatExport: z.enum(['CSV', 'Print / Save as PDF']),
  actions: flag,
  regional: flag,
});
const patch = preferences.partial();
const defaults: z.infer<typeof preferences> = {
  siteLanguage: 'en',
  history: false,
  retain: false,
  mask: true,
  recommend: true,
  analytics: false,
  retention: 'Session only',
  web: Array.from({ length: 8 }, (_, i) => i !== 6),
  supportEmail: false,
  email: Array.from({ length: 8 }, (_, i) => i === 1 || i === 7),
  digest: 'Weekly',
  quiet: '22:00 – 07:00',
  zone: 'Asia/Kolkata',
  country: 'India',
  format: 'DD/MM/YYYY',
  explanation: 'Website language',
  compact: false,
  focus: false,
  motion: false,
  contrast: false,
  size: 'Default',
  scanner: 'Show selection',
  detail: 'Overview',
  language: 'Use language preference',
  formatExport: 'CSV',
  actions: false,
  regional: false,
};
export function settings(user: Account) {
  return preferences.parse({ ...defaults, ...user.preferences });
}
export function lifetime(p: z.infer<typeof preferences>) {
  return p.history && p.retention !== 'Session only' ? parseInt(p.retention) * 86400000 : 0;
}
const confirm = z.strictObject({ password: z.string().min(1).max(128), code: code.optional() });
export function profileRoutes({ add, c }: Routes) {
  add(
    'post',
    '/account/export',
    'Export own active member data',
    confirm,
    authenticated,
    limit(3),
    async (req, res) => {
      const { user } = state(req);
      const input = parseInput(confirm, req.body);
      await proof(user, c.key, input.password, input.code);
      const owner = user._id,
        match = { owner, ...live() };
      const [scans, reports, learning, support, notifications] = await Promise.all([
        Scan.find(
          match,
          'kind status severity score signals plan feedback bookmarked ruleVersion createdAt',
        ),
        Report.find(
          match,
          'title description category platform evidenceId consentAt publish status',
        ),
        Progress.find({ owner }, 'item saved done score'),
        Ticket.find(match, 'subject category messages status createdAt'),
        Notice.find(match, 'kind title unread createdAt'),
      ]);
      res.json({
        profile: publicProfile(user),
        preferences: settings(user),
        scans,
        reports,
        learning,
        support,
        notifications,
      });
    },
  );
  add(
    'delete',
    '/account',
    'Delete own member account',
    confirm.extend({ confirm: z.literal('DELETE') }),
    authenticated,
    limit(3),
    async (req, res) => {
      const { user } = state(req);
      requireThat(user.role === 'user', 403, 'forbidden');
      const input = parseInput(confirm.extend({ confirm: z.literal('DELETE') }), req.body);
      await proof(user, c.key, input.password, input.code);
      await mongoose.connection.transaction(async (session) => {
        const owner = user._id;
        requireThat(
          (await User.deleteOne({ _id: owner, epoch: user.epoch, role: 'user' }, { session }))
            .deletedCount,
          401,
          'unauthorized',
        );
        const reports = await Report.find({ owner }, '_id').session(session);
        await Post.deleteMany({ source: { $in: reports.map((r) => r.id) } }, { session });
        for (const collection of [Session, Token, Scan, Report, Ticket, Notice, Progress]) {
          await collection.collection.deleteMany({ owner }, { session });
        }
      });
      res.set('Set-Cookie', cookie(c, '', 0)).sendStatus(204);
    },
  );
  add('get', '/account/profile', 'Own profile', undefined, authenticated, (req, res) => {
    res.json(publicProfile(state(req).user));
  });
  add(
    'patch',
    '/account/profile',
    'Update own profile',
    profile,
    authenticated,
    async (req, res) => {
      const { user } = state(req);
      const changes = parseInput(profile, req.body);
      requireThat(Object.keys(changes).length, 422, 'validation');
      const saved = await User.findOneAndUpdate(
        { _id: user._id, epoch: user.epoch },
        { $set: changes },
        { returnDocument: 'after', runValidators: true },
      );
      requireThat(saved, 401, 'unauthorized');
      res.json(publicProfile(saved));
    },
  );
  add('get', '/account/preferences', 'Own preferences', undefined, authenticated, (req, res) => {
    res.json(settings(state(req).user));
  });
  add(
    'patch',
    '/account/preferences',
    'Update preferences and shorten retention if needed',
    patch,
    authenticated,
    async (req, res) => {
      const { user } = state(req);
      const changes = parseInput(patch, req.body);
      requireThat(Object.keys(changes).length, 422, 'validation');
      const result = await mongoose.connection.transaction(async (session) => {
        const current = await User.findOne({ _id: user._id, epoch: user.epoch }).session(session);
        requireThat(current, 401, 'unauthorized');
        const before = settings(current);
        const after = preferences.parse({ ...before, ...changes });
        const ttl = lifetime(after);
        if (!ttl) await Scan.deleteMany({ owner: current._id }, { session });
        else if (ttl < lifetime(before)) {
          await Scan.deleteMany(
            { owner: current._id, createdAt: { $lte: new Date(Date.now() - ttl) } },
            { session },
          );
          await Scan.collection.updateMany(
            { owner: current._id },
            [{ $set: { expiresAt: { $min: ['$expiresAt', { $add: ['$createdAt', ttl] }] } } }],
            { session },
          );
        }
        current.preferenceRevision++;
        current.preferences = after;
        await current.save({ session });
        return after;
      });
      res.json(result);
    },
  );
}
