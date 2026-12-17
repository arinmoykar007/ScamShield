import mongoose, { Types } from 'mongoose';
import { Scan, User } from '../database';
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
import { evaluate, scanBody } from './engine';
function summary(row: InstanceType<typeof Scan>) {
  return {
    id: row.id,
    date: row.createdAt.getTime(),
    kind: row.kind,
    status: row.status,
    severity: row.severity,
    score: row.score,
    bookmarked: false,
    ruleVersion: row.ruleVersion,
  };
}
export function scanRoutes({ add }: Routes) {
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
      const result = evaluate(data, id.toHexString(), date);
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
            signals: result.evidence.map((e) => e.label),
            expiresAt: new Date(date + ttl),
          }).save({ session });
        });
      res.json({ ...result, persisted: !!ttl });
    },
  );
  add('get', '/scans/:id', 'Own retained summary', undefined, authenticated, async (req, res) => {
    const row = await Scan.findOne({
      _id: parseInput(objectId, req.params.id),
      owner: state(req).user._id,
      expiresAt: { $gt: new Date() },
    });
    requireThat(row, 404, 'not_found');
    res.json({ ...summary(row), signals: row.signals });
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
