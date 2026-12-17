import { Policy, singleton } from '../admin/governance';
import { z } from 'zod';
import mongoose from 'mongoose';
import { categories, platforms } from '../../../frontend/src/pages/member/model';
import {
  authenticated,
  limit,
  parseInput,
  state,
  paging,
  objectId,
  requireThat,
  digest,
  type Routes,
} from '../core';
import { Scan } from '../database';
import { Report, Post, live } from './records';
const category = z.enum(categories),
  platform = z.enum(platforms);
const input = z.strictObject({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(2000),
  category,
  platform,
  processingConsent: z.literal(true),
  publish: z.boolean(),
  evidenceId: objectId.optional(),
});
const filters = paging.extend({ category: category.optional(), platform: platform.optional() });
export function communityRoutes({ add }: Routes) {
  add(
    'post',
    '/reports',
    'Submit a private report',
    input,
    authenticated,
    limit(5, 300000),
    async (req, res) => {
      requireThat(
        (await Policy.findOne(singleton))?.reportsEnabled !== false,
        503,
        'reports_paused',
      );
      const { user } = state(req);
      const { title, description, category, platform, publish, evidenceId } = parseInput(
        input,
        req.body,
      );
      if (evidenceId)
        requireThat(
          await Scan.exists({ _id: evidenceId, owner: user._id, ...live() }),
          404,
          'not_found',
        );
      const fingerprint = digest(description.normalize('NFKC').toLowerCase().replace(/\s+/g, ' '));
      try {
        const row = await Report.create({
          owner: user._id,
          title,
          description,
          category,
          platform,
          publish,
          evidenceId,
          consentAt: new Date(),
          fingerprint,
        });
        res.status(201).json({ id: row.id, status: row.status });
      } catch (e) {
        requireThat(
          !(e instanceof mongoose.mongo.MongoServerError && e.code === 11000),
          409,
          'duplicate',
        );
        throw e;
      }
    },
  );
  add('get', '/reports', 'Own reports', undefined, authenticated, async (req, res) => {
    const { page, pageSize } = parseInput(paging, req.query);
    const match = { owner: state(req).user._id, ...live() };
    const items = await Report.find(match, 'title status category createdAt')
      .sort('-createdAt -_id')
      .skip((page - 1) * pageSize)
      .limit(pageSize);
    res.json({
      page,
      pageSize,
      total: await Report.countDocuments(match),
      items: items.map((r) => ({
        id: r.id,
        title: r.title,
        status: r.status,
        category: r.category,
        date: r.createdAt,
      })),
    });
  });
  add(
    'get',
    '/reports/:id',
    'Private report status',
    undefined,
    authenticated,
    async (req, res) => {
      const r = await Report.findOne({
        owner: state(req).user._id,
        _id: parseInput(objectId, req.params.id),
        ...live(),
      });
      requireThat(r, 404, 'not_found');
      res.json({
        id: r.id,
        status: r.status,
        title: r.title,
        category: r.category,
        description: r.description,
        platform: r.platform,
        publish: r.publish,
        evidenceId: r.evidenceId,
      });
    },
  );
  add(
    'get',
    '/community',
    'Moderated community submissions',
    undefined,
    authenticated,
    async (req, res) => {
      const { page, pageSize, ...filter } = parseInput(filters, req.query);
      const match = { ...filter, ...live() };
      const rows = await Post.find(match)
        .sort('-createdAt -_id')
        .skip((page - 1) * pageSize)
        .limit(pageSize);
      res.json({
        page,
        pageSize,
        total: await Post.countDocuments(match),
        items: rows.map((r) => ({
          id: r.id,
          category: r.category,
          platform: r.platform,
          date: r.createdAt.toISOString().slice(0, 10),
          title: 'Community report · ' + r.category,
          description: 'User-submitted concern. Not independently verified.',
        })),
      });
    },
  );
  add(
    'get',
    '/community/insights',
    'Published category counts and daily activity',
    undefined,
    authenticated,
    async (req, res) => {
      const { rangeDays } = parseInput(
        z.strictObject({ rangeDays: z.enum(['7', '30']).default('7') }),
        req.query,
      );
      const rows = await Post.aggregate([
        {
          $match: {
            ...live(),
            createdAt: { $gte: new Date(Date.now() - Number(rangeDays) * 86400000) },
          },
        },
        {
          $group: {
            _id: {
              category: '$category',
              day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            },
            n: { $sum: 1 },
          },
        },
      ]).option({ maxTimeMS: 3000 });
      const categories: Record<string, number> = {},
        days: Record<string, number> = {};
      for (const {
        _id: { category, day },
        n,
      } of rows) {
        categories[category] = (categories[category] ?? 0) + n;
        days[day] = (days[day] ?? 0) + n;
      }
      res.json({
        categories,
        activity: Object.keys(days)
          .sort()
          .map((date) => ({ date, count: days[date] })),
      });
    },
  );
}
