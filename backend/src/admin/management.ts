import { z } from 'zod';
import { action, read } from './actions';
import type { Mailer } from '../auth/security';
import { User, Scan } from '../database';
import { parseInput, paging, requireThat, type Routes } from '../core';
import { Report, Post, Ticket, live } from '../member/records';
import { Lesson, lessonId } from '../member/learning';
import { message, notify } from '../member/inbox';
import { lessons } from '../../../frontend/src/pages/learning/content';

export function management(api: Routes, delivery?: Mailer) {
  read(api, 'users', 'users.read', async (req, res) => {
    const { page, pageSize, query, role, status, order } = parseInput(
      paging.extend({
        query: z.string().trim().max(254).optional(),
        role: z.enum(['user', 'admin']).optional(),
        status: z.enum(['active', 'suspended', 'unverified']).optional(),
        order: z.enum(['oldest', 'newest']).default('newest'),
      }),
      req.query,
    );
    const match = {
      ...(role ? { role } : {}),
      ...(status
        ? {
            suspended: status === 'suspended',
            ...(status !== 'suspended' ? { verified: status === 'active' } : {}),
          }
        : {}),
      ...(query
        ? query.includes('@')
          ? { email: query.toLowerCase() }
          : /^[a-f0-9]{24}$/i.test(query)
            ? { _id: query }
            : { name: new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }
        : {}),
    };
    const rows = await User.find(match, 'name role verified suspended createdAt')
      .sort(order === 'oldest' ? 'createdAt _id' : '-createdAt -_id')
      .maxTimeMS(3000)
      .skip((page - 1) * pageSize)
      .limit(pageSize);
    const groups = await User.aggregate<{
      _id: 'active' | 'suspended' | 'unverified';
      count: number;
    }>([
      {
        $group: {
          _id: {
            $cond: ['$suspended', 'suspended', { $cond: ['$verified', 'active', 'unverified'] }],
          },
          count: { $sum: 1 },
        },
      },
    ]).option({ maxTimeMS: 3000 });
    const counts = { active: 0, suspended: 0, unverified: 0 };
    for (const row of groups) counts[row._id] = row.count;
    res.json({
      counts,
      page,
      pageSize,
      total: await User.countDocuments(match).maxTimeMS(3000),
      items: rows.map((u) => ({
        id: u.id,
        name: u.name,
        createdAt: u.createdAt,
        role: u.role,
        verified: u.verified,
        suspended: u.suspended,
      })),
    });
  });
  read(api, 'users/:id', 'users.read', async (req, res) => {
    const u = await User.findById(req.params.id, 'name role email verified suspended createdAt');
    requireThat(u, 404, 'not_found');
    res.json({
      id: u.id,
      name: u.name,
      role: u.role,
      email: u.email,
      verified: u.verified,
      suspended: u.suspended,
      createdAt: u.createdAt,
    });
  });
  read(api, 'reports', 'reports.manage', async (req, res) => {
    const { page, pageSize, status } = parseInput(
      paging.extend({
        status: z.enum(['pending', 'published', 'rejected', 'removed']).default('pending'),
      }),
      req.query,
    );
    const match = { status, ...live() };
    const items = await Report.find(match, 'title status category platform publish createdAt')
      .sort('-createdAt -_id')
      .skip((page - 1) * pageSize)
      .limit(pageSize);
    res.json({ items, page, pageSize, total: await Report.countDocuments(match) });
  });
  read(api, 'reports/:id', 'reports.manage', async (req, res) => {
    const r = await Report.findOne({ _id: req.params.id, ...live() });
    requireThat(r, 404, 'not_found');
    const evidence = r.evidenceId
      ? await Scan.findOne(
          { _id: r.evidenceId, owner: r.owner, ...live() },
          'kind severity status ruleVersion -_id',
        )
      : undefined;
    res.json({
      id: r.id,
      status: r.status,
      title: r.title,
      description: r.description,
      publish: r.publish,
      category: r.category,
      platform: r.platform,
      evidence,
    });
  });
  action(
    api,
    'reports/:id',
    'reports.manage',
    'report.moderate',
    z.discriminatedUnion('action', [
      z.strictObject({ action: z.literal('publish'), redactionReviewed: z.literal(true) }),
      z.strictObject({ action: z.enum(['reject', 'remove']) }),
    ]),
    async ({ id, actor, session, change }) => {
      const r = await Report.findOne({ _id: id, ...live() }).session(session);
      requireThat(r, 404, 'not_found');
      requireThat(!r.owner.equals(actor._id), 403, 'self_review');
      requireThat(
        change.action === 'remove' ? r.status === 'published' : r.status === 'pending',
        409,
        'invalid_transition',
      );
      if (change.action === 'publish') {
        requireThat(r.publish, 409, 'private_report');
        // Public projections contain only enum values. No private title, evidence, owner or prose.
        await new Post({
          source: id,
          category: r.category,
          platform: r.platform,
          expiresAt: r.expiresAt,
        }).save({ session });
        r.status = 'published';
      } else if (change.action === 'remove') {
        await Post.deleteOne({ source: id }, { session });
        r.status = 'removed';
      } else r.status = 'rejected';
      await r.save({ session });
      return {
        target: r._id,
        value: { status: r.status },
        after: async () => {
          const u = await User.findById(r.owner);
          if (u) await notify(u, 'report');
        },
      };
    },
  );
  read(api, 'lessons', 'lessons.manage', async (_req, res) => {
    const edits = new Map((await Lesson.find().limit(lessons.length)).map((l) => [l.item, l]));
    res.json(
      lessons.map((l) => ({
        id: l.id,
        title: edits.get(l.id)?.title ?? l.name,
        published: edits.get(l.id)?.published ?? true,
      })),
    );
  });
  action(
    api,
    'lessons',
    'lessons.manage',
    'lesson.edit',
    z.strictObject({
      id: lessonId,
      title: z.string().trim().min(2).max(160),
      reading: z.string().trim().min(5).max(5000),
      published: z.boolean(),
    }),
    async ({ session, change }) => {
      const { id, ...fields } = change;
      const row = await Lesson.findOneAndUpdate(
        { item: id },
        { $set: fields },
        { upsert: true, returnDocument: 'after', runValidators: true, session },
      );
      return { target: row!._id };
    },
  );
  read(api, 'support', 'tickets.manage', async (req, res) => {
    const { page, pageSize, status } = parseInput(
      paging.extend({ status: z.enum(['open', 'resolved']).default('open') }),
      req.query,
    );
    const match = { status, ...live() };
    const items = await Ticket.find(match, 'subject category status createdAt')
      .sort('-createdAt -_id')
      .skip((page - 1) * pageSize)
      .limit(pageSize);
    res.json({ page, pageSize, total: await Ticket.countDocuments(match), items });
  });
  read(api, 'support/:id', 'tickets.manage', async (req, res) => {
    const t = await Ticket.findOne(
      { _id: req.params.id, ...live() },
      'subject category status messages createdAt',
    );
    requireThat(t, 404, 'not_found');
    res.json(t);
  });
  action(
    api,
    'support/:id',
    'tickets.manage',
    'ticket.update',
    z.discriminatedUnion('action', [
      z.strictObject({ action: z.literal('reply'), text: message }),
      z.strictObject({ action: z.enum(['resolve', 'reopen']) }),
    ]),
    async ({ session, id, change, actor }) => {
      const t = await Ticket.findOne({ _id: id, ...live() }).session(session);
      requireThat(t, 404, 'not_found');
      requireThat(!t.owner.equals(actor._id), 403, 'self_review');
      requireThat(
        t.status === (change.action === 'reopen' ? 'resolved' : 'open'),
        409,
        'invalid_transition',
      );
      if (change.action === 'reply') {
        requireThat(t.messages.length < 50, 409, 'thread_full');
        t.messages.push({ staff: true, text: change.text });
      } else t.status = change.action === 'resolve' ? 'resolved' : 'open';
      await t.save({ session });
      return {
        target: t._id,
        after: async () => {
          const u = await User.findById(t.owner);
          if (u) await notify(u, 'support', delivery, t.emailConsent);
        },
      };
    },
  );
}
