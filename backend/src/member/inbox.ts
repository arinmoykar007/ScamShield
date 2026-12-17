import { z } from 'zod';
import {
  authenticated,
  limit,
  parseInput,
  requireThat,
  state,
  paging,
  objectId,
  type Routes,
} from '../core';
import { log } from '../config';
import type { Account } from '../database';
import type { Mailer } from '../auth/security';
import { settings } from './profile';
import { Notice, Ticket, live } from './records';
const messages = {
  security: 'Account security settings changed',
  support: 'Support ticket updated',
  report: 'Report status updated',
  risk: 'High-risk result recorded',
};
export async function notify(
  user: Account,
  kind: keyof typeof messages,
  delivery?: Mailer,
  emailConsent = false,
) {
  const p = settings(user);
  const channel = { security: 7, report: 2, risk: 1, support: 2 }[kind];
  try {
    if (kind === 'support' || p.web[channel])
      await Notice.create({ owner: user._id, title: messages[kind], kind });
    if (
      user.verified &&
      ((kind === 'security' && p.email[7]) ||
        (kind === 'support' && emailConsent && p.supportEmail))
    )
      await delivery?.update?.({ to: user.email, kind });
  } catch {
    log.warn({ kind }, 'notification delivery failed');
  }
}
const filter = paging.extend({
  unread: z.enum(['true', 'false']).optional(),
  kind: z.enum(['support', 'report', 'risk', 'security']).optional(),
});
const update = z.strictObject({
  ids: z.union([z.literal('all'), z.array(objectId).min(1).max(100)]),
  unread: z.boolean(),
});
export const message = z.string().trim().min(1).max(2000);
const ticket = z.strictObject({
  subject: z.string().trim().min(1).max(120),
  description: message,
  category: z.string().trim().min(1).max(60),
  emailConsent: z.boolean().default(false),
});
const reply = z.strictObject({ text: message });
export function inboxRoutes({ add }: Routes) {
  add('get', '/notifications', 'Own notifications', undefined, authenticated, async (req, res) => {
    const { page, pageSize, kind, unread } = parseInput(filter, req.query);
    const match = {
      owner: state(req).user._id,
      ...live(),
      ...(kind ? { kind } : {}),
      ...(unread ? { unread: unread === 'true' } : {}),
    };
    const items = await Notice.find(match)
      .sort('-createdAt -_id')
      .skip((page - 1) * pageSize)
      .limit(pageSize);
    res.json({
      page,
      pageSize,
      total: await Notice.countDocuments(match),
      items: items.map((n) => ({
        id: n.id,
        title: n.title,
        kind: n.kind,
        time: n.createdAt,
        unread: n.unread,
      })),
    });
  });
  add(
    'patch',
    '/notifications',
    'Mark selected or all notifications',
    update,
    authenticated,
    async (req, res) => {
      const { ids, unread } = parseInput(update, req.body);
      await Notice.updateMany(
        { owner: state(req).user._id, ...live(), ...(ids === 'all' ? {} : { _id: { $in: ids } }) },
        { $set: { unread } },
      );
      res.sendStatus(204);
    },
  );
  add(
    'post',
    '/support',
    'Open a support ticket',
    ticket,
    authenticated,
    limit(5),
    async (req, res) => {
      const { description, ...data } = parseInput(ticket, req.body);
      const saved = await Ticket.create({
        ...data,
        owner: state(req).user._id,
        messages: [{ staff: false, text: description }],
      });
      res.status(201).json({ id: saved.id, status: saved.status });
    },
  );
  add('get', '/support', 'Own support tickets', undefined, authenticated, async (req, res) => {
    const { page, pageSize } = parseInput(paging, req.query);
    const match = { owner: state(req).user._id, ...live() };
    const rows = await Ticket.find(match, 'status category subject createdAt')
      .sort('-createdAt -_id')
      .skip((page - 1) * pageSize)
      .limit(pageSize);
    res.json({
      page,
      pageSize,
      total: await Ticket.countDocuments(match),
      items: rows.map((t) => ({
        id: t.id,
        status: t.status,
        subject: t.subject,
        category: t.category,
        date: t.createdAt,
      })),
    });
  });
  add(
    'get',
    '/support/:id',
    'Own support conversation',
    undefined,
    authenticated,
    async (req, res) => {
      const t = await Ticket.findOne({
        _id: parseInput(objectId, req.params.id),
        owner: state(req).user._id,
        ...live(),
      });
      requireThat(t, 404, 'not_found');
      res.json({
        id: t.id,
        status: t.status,
        subject: t.subject,
        category: t.category,
        messages: t.messages,
      });
    },
  );
  add(
    'post',
    '/support/:id/reply',
    'Reply to own open ticket',
    reply,
    authenticated,
    limit(10),
    async (req, res) => {
      const { text } = parseInput(reply, req.body);
      const changed = await Ticket.updateOne(
        {
          _id: parseInput(objectId, req.params.id),
          owner: state(req).user._id,
          ...live(),
          status: 'open',
          'messages.49': { $exists: false },
        },
        { $push: { messages: { text, staff: false } } },
        { runValidators: true },
      );
      requireThat(changed.modifiedCount, 404, 'not_found');
      res.sendStatus(204);
    },
  );
}
