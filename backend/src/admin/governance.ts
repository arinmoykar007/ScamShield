import { model, Schema, Types } from 'mongoose';
import { z } from 'zod';
import { RuleSet, Scan, options, revision } from '../database';
import { action, read } from './actions';
import { digest, paging, parseInput, requireThat, type Routes } from '../core';
import { live } from '../member/records';
const policy = new Schema(
  {
    version: revision,
    key: { type: String, unique: true, required: true },
    active: Schema.Types.ObjectId,
    aiEnabled: { type: Boolean, default: true },
    reportsEnabled: { type: Boolean, default: true },
  },
  options,
);
export const Policy = model('Policy', policy);
export const singleton = { key: 'application' };
const literal = z
  .string()
  .trim()
  .min(3)
  .max(64)
  .regex(/^[\p{L}\p{M}\p{N} ]+$/u);
const indicator = z.strictObject({
  label: z.enum(['pressure', 'credentials', 'identity', 'payment', 'offer', 'link']),
  pattern: literal,
});
const draft = z
  .strictObject({ indicators: z.array(indicator).min(1).max(20) })
  .refine(
    (v) => new Set(v.indicators.map((x) => x.pattern.toLowerCase())).size === v.indicators.length,
  );
const phases = z.enum(['draft', 'approved', 'published', 'rejected']);
export function governance(api: Routes) {
  read(api, 'rules', 'rules.manage', async (req, res) => {
    const { page, pageSize, phase } = parseInput(
      paging.extend({ phase: phases.optional() }),
      req.query,
    );
    const match = phase ? { phase } : { phase: { $exists: true } };
    const items = await RuleSet.find(match)
      .sort('-createdAt -_id')
      .limit(pageSize)
      .skip((page - 1) * pageSize);
    res.json({
      items,
      page,
      pageSize,
      total: await RuleSet.countDocuments(match),
      active: (await Policy.findOne(singleton))?.active ?? null,
    });
  });
  action(api, 'rules', 'rules.manage', 'rules.draft', draft, async ({ change, actor, session }) => {
    const indicators = change.indicators.map(({ label, pattern }) => ({
      label,
      pattern: pattern.toLowerCase(),
      points: 0,
    }));
    const id = new Types.ObjectId();
    const rule = await new RuleSet({
      _id: id,
      release: 'literal-' + id.toHexString(),
      indicators,
      digest: digest(JSON.stringify(indicators)),
      author: actor._id,
      phase: 'draft',
    }).save({ session });
    return { target: id, value: { id, release: rule.release, phase: rule.phase } };
  });
  action(
    api,
    'rules/:id',
    'rules.manage',
    'rules.transition',
    z.strictObject({ action: z.enum(['approve', 'reject', 'publish', 'activate', 'deactivate']) }),
    async ({ actor, session, id, change }) => {
      const r = await RuleSet.findOne({ _id: id, phase: { $exists: true } }).session(session);
      requireThat(r, 404, 'not_found');
      requireThat(!r.author?.equals(actor._id), 403, 'independent_review');
      const op = change.action;
      if (op === 'approve' || op === 'reject') {
        requireThat(r.phase === 'draft', 409, 'invalid_transition');
        r.phase = op === 'approve' ? 'approved' : 'rejected';
        r.reviewer = actor._id;
        await r.save({ session });
      } else if (op === 'publish') {
        requireThat(r.phase === 'approved' && r.reviewer, 409, 'invalid_transition');
        r.phase = 'published';
        await r.save({ session });
      } else {
        requireThat(r.phase === 'published', 409, 'invalid_transition');
        if (op === 'activate')
          await Policy.updateOne(singleton, { $set: { active: r._id } }, { session, upsert: true });
        else
          requireThat(
            (
              await Policy.updateOne(
                { ...singleton, active: r._id },
                { $unset: { active: 1 } },
                { session },
              )
            ).modifiedCount,
            409,
            'inactive',
          );
      }
      return { target: r._id, value: { phase: r.phase } };
    },
  );
  read(api, 'feedback', 'feedback.manage', async (req, res) => {
    const { page, pageSize } = parseInput(paging, req.query);
    const match = { feedback: { $exists: true }, feedbackReviewed: false, ...live() };
    const items = await Scan.find(match, 'feedback kind severity ruleVersion')
      .sort('-_id')
      .skip((page - 1) * pageSize)
      .limit(pageSize);
    res.json({ items, page, pageSize, total: await Scan.countDocuments(match) });
  });
  action(
    api,
    'feedback/:id',
    'feedback.manage',
    'feedback.review',
    z.strictObject({ reviewed: z.literal(true) }),
    async ({ id, session }) => {
      const r = await Scan.findOneAndUpdate(
        { _id: id, feedback: { $exists: true }, feedbackReviewed: false, ...live() },
        { $set: { feedbackReviewed: true } },
        { session },
      );
      requireThat(r, 404, 'not_found');
      return { target: r._id };
    },
  );
}
export async function supplemental(active: Types.ObjectId | null | undefined, raw: string) {
  if (!active) return;
  const r = await RuleSet.findOne({ _id: active, phase: 'published' });
  requireThat(r && r.indicators.length <= 20, 503, 'invalid_release');
  const normalized = r.indicators.map(({ label, pattern, points }) => ({ label, pattern, points }));
  requireThat(
    normalized.every((i) => i.points === 0 && literal.safeParse(i.pattern).success) &&
      digest(JSON.stringify(normalized)) === r.digest,
    503,
    'invalid_release',
  );
  const hits = normalized.flatMap(({ label, pattern }) => {
    // Patterns are bounded literals. A non-ASCII case mapping must not shift offsets.
    const start = raw.indexOf(pattern);
    const index =
      start >= 0 ? start : raw.replace(/[A-Z]/g, (c) => c.toLowerCase()).indexOf(pattern);
    return index < 0 ? [] : [{ label, start: index, end: index + pattern.length, points: 0 }];
  });
  return { release: r.release, hits };
}
