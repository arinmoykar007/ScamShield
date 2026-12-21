import { safeBrowsing } from './reputation';
import { pool } from './pool';
import { Policy, singleton, supplemental } from '../admin/governance';
import { original } from '../../../frontend/src/features/scans/analysis';
import { notify } from '../member/inbox';
import mongoose, { Types } from 'mongoose';
import { Scan, User, type Account } from '../database';
import {
  authenticated,
  limit,
  objectId,
  parseInput,
  requireThat,
  state,
  type Routes,
} from '../core';
import { lifetime, settings } from '../member/profile';
import { analyzeScan, gemini } from './assist';
import { ocrRoutes, reviewed, cancellation } from './ocr';
import { evaluate, scanBody } from './engine';
import { z } from 'zod';
const rating = z.strictObject({ choice: z.enum(['helpful', 'inaccurate', 'unclear']) });
export function summary(row: InstanceType<typeof Scan>) {
  return {
    id: row.id,
    date: row.createdAt.getTime(),
    kind: row.kind,
    status: row.status,
    severity: row.severity,
    score: row.score,
    bookmarked: row.bookmarked,
    ruleVersion: row.ruleVersion,
  };
}
export function scanRoutes(api: Routes) {
  const { add, c } = api;
  ocrRoutes(api);
  const reputation = c.safeBrowsing ? safeBrowsing(c.safeBrowsing) : undefined;
  const ai = c.gemini ? gemini(c.gemini) : undefined;
  const providers = pool(c);
  // state(req) loads the current account and security epoch on every request.
  const scorer = (user: Account, legacy = false) =>
    providers.forUser(
      user.id,
      user.verified,
      ai,
      legacy,
      !user.verified &&
        user.role === 'user' &&
        !user.suspended &&
        !!user.totp &&
        user.groqPilotEpoch === user.epoch,
    );
  add(
    'get',
    '/scans/ai-eligibility',
    'Check access to contextual scoring',
    undefined,
    authenticated,
    async (req, res) => {
      const { user } = state(req);
      res.json({
        eligible: !!scorer(user) && (await Policy.findOne(singleton))?.aiEnabled !== false,
      });
    },
  );
  add(
    'post',
    '/scans',
    'Analyze submitted text with local rules',
    scanBody,
    authenticated,
    limit(30),
    async (req, res) => {
      const { user } = state(req);
      const data = parseInput(scanBody, req.body);
      const id = new Types.ObjectId();
      const date = Date.now();
      let extracted = false;
      if (data.input.kind === 'Screenshot' && data.input.attachmentId) {
        requireThat(
          reviewed(c.key, user.id, data.input.text, data.input.attachmentId),
          501,
          'ocr_unavailable',
        );
        delete data.input.attachmentId;
        extracted = true;
      }
      const base = evaluate(data, id.toHexString(), date);
      base.ocrPerformed = extracted;
      const policy = await Policy.findOne(singleton);
      const supplementalSignals = await supplemental(policy?.active, original(data.input));
      if (supplementalSignals) base.ruleVersion += '+' + supplementalSignals.release;
      const result = {
        // Per-request authorization is independent of the client capability check.
        ...(await analyzeScan(
          base,
          data,
          cancellation(res),
          policy?.aiEnabled === false || !ai || !user.verified
            ? undefined
            : {
                async analyze(context, signal) {
                  await providers.reserveScan(user.id);
                  return ai.analyze(context, signal, user.id);
                },
              },
          undefined,
          reputation,
          user.id,
          policy?.aiEnabled !== false
            ? scorer(user, data.scoringConsent === 'gemini-score-v1')
            : undefined,
        )),
        supplemental: supplementalSignals,
      };
      const ttl = lifetime(settings(user));
      if (ttl)
        await mongoose.connection.transaction(async (session) => {
          // Serialize consent changes with summary creation without saving any source text.
          const write = await User.updateOne(
            { _id: user._id, epoch: user.epoch, preferenceRevision: user.preferenceRevision },
            { $currentDate: { updatedAt: true } },
            { session, timestamps: false },
          );
          requireThat(write.matchedCount, 409, 'preferences_changed');
          const { kind, status, ruleVersion, score, severity } = result;
          await new Scan({
            _id: id,
            owner: user._id,
            kind,
            status,
            ruleVersion,
            score,
            severity,
            plan: result.plan,
            signals: [
              ...new Set([
                ...result.evidence.map((e) => e.label),
                ...(supplementalSignals?.hits.map((h) => h.label) ?? []),
              ]),
            ],
            expiresAt: new Date(date + ttl),
          }).save({ session });
        });
      if (result.severity === 'High' || result.severity === 'Critical') await notify(user, 'risk');
      res.json({ ...result, persisted: !!ttl });
    },
  );
  add(
    'post',
    '/scans/:id/feedback',
    'Rate own retained analysis',
    rating,
    authenticated,
    async (req, res) => {
      const { choice } = parseInput(rating, req.body);
      const saved = await Scan.updateOne(
        {
          _id: parseInput(objectId, req.params.id),
          owner: state(req).user._id,
          expiresAt: { $gt: new Date() },
        },
        { $set: { feedback: choice, feedbackReviewed: false } },
      );
      requireThat(saved.matchedCount, 404, 'not_found');
      res.sendStatus(204);
    },
  );
  add('get', '/scans/:id', 'Own retained summary', undefined, authenticated, async (req, res) => {
    const row = await Scan.findOne({
      _id: parseInput(objectId, req.params.id),
      owner: state(req).user._id,
      expiresAt: { $gt: new Date() },
    });
    requireThat(row, 404, 'not_found');
    res.json({ ...summary(row), signals: row.signals, plan: row.plan });
  });
  add(
    'get',
    '/dashboard',
    'Own retained statistics and recent summaries',
    undefined,
    authenticated,
    async (req, res) => {
      const match = { owner: state(req).user._id, expiresAt: { $gt: new Date() } };
      const [groups, recent] = await Promise.all([
        Scan.aggregate([
          { $match: match },
          {
            $facet: {
              risks: [{ $group: { _id: '$severity', count: { $sum: 1 } } }],
              activity: [
                {
                  $group: {
                    _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d' } },
                    count: { $sum: 1 },
                  },
                },
                { $sort: { _id: 1 } },
              ],
            },
          },
        ]),
        Scan.find(match).sort({ createdAt: -1, _id: -1 }).limit(5),
      ]);
      const risks: Record<string, number> = {
        Low: 0,
        Moderate: 0,
        High: 0,
        Critical: 0,
        Unknown: 0,
      };
      for (const row of groups[0].risks) risks[row._id] = row.count;
      res.json({
        total: Object.values(risks).reduce((a, b) => a + b, 0),
        risks,
        recent: recent.map(summary),
        activity: groups[0].activity.map(({ _id, count }: { _id: string; count: number }) => ({
          date: _id,
          count,
        })),
      });
    },
  );
}
