import { z } from 'zod';
import mongoose from 'mongoose';
import {
  authenticated,
  objectId,
  paging,
  parseInput,
  requireThat,
  state,
  type Routes,
} from '../core';
import { Scan } from '../database';
import { summary } from './routes';
const ids = z
  .array(objectId)
  .min(1)
  .max(100)
  .refine((a) => new Set(a).size === a.length);
const filters = z.strictObject({
  query: z.string().trim().max(80).optional(),
  type: z.enum(['Message', 'Screenshot', 'Email', 'URL', 'All types']).optional(),
  risk: z.enum(['Low', 'Moderate', 'High', 'Critical', 'Unknown', 'All risks']).optional(),
  stars: z.enum(['true', 'false']).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  sort: z.enum(['Newest', 'Oldest', 'Highest risk', 'Lowest risk']).optional(),
});
const search = paging.extend(filters.shape);
const select = z.strictObject({ ids });
const bookmarks = select.extend({ bookmarked: z.boolean() });
const comparison = z.strictObject({ ids: ids.refine((a) => a.length === 2) });
const exportBody = z
  .strictObject({
    ids: ids.optional(),
    filters: filters.optional(),
    format: z.enum(['csv', 'json']),
    includeOriginal: z.literal(false),
    details: z.boolean(),
  })
  .refine((v) => !!v.ids !== !!v.filters);
export function csv(value: unknown) {
  const s = String(value ?? '');
  return '"' + (/^[\s\p{Cc}]*[=+@-]/u.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"';
}
function selection(owner: mongoose.Types.ObjectId, f: z.infer<typeof filters> = {}) {
  const query = f.query?.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = query ? new RegExp(query, 'i') : undefined;
  requireThat(!f.from || !f.to || f.from <= f.to, 422, 'dates');
  return {
    owner,
    expiresAt: { $gt: new Date() },
    ...(match
      ? {
          $or: [
            { signals: match },
            { severity: match },
            { kind: match },
            { status: match },
            ...(objectId.safeParse(f.query).success ? [{ _id: f.query }] : []),
          ],
        }
      : {}),
    ...(f.stars === 'true' ? { bookmarked: true } : {}),
    ...(f.type && f.type !== 'All types' ? { kind: f.type } : {}),
    ...(f.risk && f.risk !== 'All risks' ? { severity: f.risk } : {}),
    ...(f.from || f.to
      ? {
          createdAt: {
            ...(f.from ? { $gte: new Date(f.from) } : {}),
            ...(f.to ? { $lt: new Date(Date.parse(f.to) + 86400000) } : {}),
          },
        }
      : {}),
  };
}
function order(sort?: string) {
  return sort === 'Highest risk'
    ? '-score -_id'
    : sort === 'Lowest risk'
      ? 'score _id'
      : sort === 'Oldest'
        ? 'createdAt _id'
        : '-createdAt -_id';
}
export function historyRoutes({ add }: Routes) {
  add(
    'get',
    '/history',
    'Search own retained summaries',
    undefined,
    authenticated,
    async (req, res) => {
      const f = parseInput(search, req.query);
      const { page, pageSize } = f;
      const match = selection(state(req).user._id, f);
      const [items, total] = await Promise.all([
        Scan.find(match)
          .sort(order(f.sort))
          .skip((page - 1) * pageSize)
          .limit(pageSize)
          .maxTimeMS(3000),
        Scan.countDocuments(match).maxTimeMS(3000),
      ]);
      res.json({ page, pageSize, total, items: items.map(summary) });
    },
  );
  for (const operation of ['bookmark', 'delete']) {
    const schema = operation === 'delete' ? select : bookmarks;
    add(
      'post',
      '/history/' + operation,
      operation + ' selected own scans',
      schema,
      authenticated,
      async (req, res) => {
        const changes =
          operation === 'delete' ? parseInput(select, req.body) : parseInput(bookmarks, req.body);
        const { ids } = changes;
        const filter = { ...selection(state(req).user._id), _id: { $in: ids } };
        await mongoose.connection.transaction(async (session) => {
          const n =
            'bookmarked' in changes
              ? (
                  await Scan.updateMany(
                    filter,
                    { $set: { bookmarked: changes.bookmarked === true } },
                    { session },
                  )
                ).matchedCount
              : (await Scan.deleteMany(filter, { session })).deletedCount;
          requireThat(n === ids.length, 404, 'not_found');
        });
        res.sendStatus(204);
      },
    );
  }
  add(
    'post',
    '/history/compare',
    'Compare two own summaries',
    comparison,
    authenticated,
    async (req, res) => {
      const { ids } = parseInput(comparison, req.body);
      const records = await Scan.find({ ...selection(state(req).user._id), _id: { $in: ids } });
      requireThat(records.length === 2, 404, 'not_found');
      res.json(
        ids.map((id) => {
          const row = records.find((s) => s.id === id)!;
          return { ...summary(row), signals: row.signals };
        }),
      );
    },
  );
  add(
    'post',
    '/history/export',
    'Export up to 100 summaries',
    exportBody,
    authenticated,
    async (req, res) => {
      const input = parseInput(exportBody, req.body);
      const rows = await Scan.find({
        ...selection(state(req).user._id, input.filters),
        ...(input.ids ? { _id: { $in: input.ids } } : {}),
      })
        .sort(order(input.filters?.sort))
        .limit(101)
        .maxTimeMS(3000);
      requireThat(!input.ids || input.ids.length === rows.length, 404, 'not_found');
      requireThat(rows.length <= 100, 422, 'narrow_export');
      const items = rows.map((r) => ({
        ...summary(r),
        ...(input.details ? { signals: r.signals.join(' | ') } : {}),
      }));
      if (input.format === 'json') {
        res.attachment('history.json').json(items);
        return;
      }
      const header = [
        'id',
        'date',
        'kind',
        'status',
        'severity',
        'score',
        'bookmarked',
        'ruleVersion',
        ...(input.details ? ['signals'] : []),
      ];
      res
        .attachment('history.csv')
        .type('text/csv')
        .send(
          [header, ...items.map((item) => Object.values(item))]
            .map((row) => row.map(csv).join(','))
            .join('\r\n'),
        );
    },
  );
}
