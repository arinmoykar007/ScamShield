import mongoose, { Schema, model } from 'mongoose';
mongoose.set('bufferCommands', false);
mongoose.set('autoIndex', false);
mongoose.set('autoCreate', false);
export const options = { timestamps: true, strict: 'throw', versionKey: 'schemaRevision' } as const;
export const owner = { type: Schema.Types.ObjectId, ref: 'User', required: true } as const;
const expiry = { type: Date, required: true, expires: 0 } as const;
export const required = { type: String, required: true } as const;
export const revision = { type: Number, default: 1 } as const;
export const grants = {
  user: [],
  admin: [
    'users.status',
    'audit.read',
    'users.read',
    'reports.manage',
    'lessons.manage',
    'tickets.manage',
    'rules.manage',
    'feedback.manage',
    'operations.read',
    'settings.manage',
  ],
} as const;
const user = new Schema(
  {
    version: revision,
    email: { ...required, unique: true, lowercase: true, trim: true, maxLength: 254 },
    passwordHash: required,
    name: { ...required, maxLength: 100 },
    first: { type: String, default: '' },
    last: { type: String, default: '' },
    phone: { type: String, default: '' },
    verified: { type: Boolean, default: false },
    // A separate Groq grant expires on any account security epoch change.
    groqPilotEpoch: Number,
    googleSubject: { type: String, unique: true, sparse: true },
    // Reserved for independently established proof. Linking never issues a grant.
    groqGrant: {
      type: new Schema(
        {
          binding: required,
          epoch: { type: Number, required: true },
          policy: required,
          country: required,
          issuedAt: { type: Date, required: true },
          proofUntil: { type: Date, required: true },
          expiresAt: { type: Date, required: true },
        },
        { _id: false, strict: 'throw' },
      ),
    },
    operatorEstablished: { type: Boolean, immutable: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    suspended: { type: Boolean, default: false },
    epoch: { type: Number, default: 0 },
    preferenceRevision: { type: Number, default: 0 },
    preferences: { type: Schema.Types.Mixed, default: () => ({}) },
    totp: String,
    lastStep: { type: Number, default: -1 },
    recovery: [String],
  },
  options,
);
export const User = model('User', user);
// Permanent single-document guard, independent of the expiring audit history.
export const AdminBootstrap = model(
  'AdminBootstrap',
  new Schema(
    {
      _id: String,
      owner,
    },
    options,
  ),
);
export type Account = InstanceType<typeof User>;
const session = new Schema(
  {
    version: revision,
    owner,
    epoch: { type: Number, required: true },
    hash: { ...required, unique: true },
    expiresAt: expiry,
    stage: { ...required, enum: ['active', 'challenge'] },
    duration: { type: Number, required: true },
    device: required,
    pending: String,
    pendingUntil: Date,
    googleChallenge: String,
    googleUntil: Date,
    seen: { type: Date, default: Date.now },
  },
  options,
);
session.index({ owner: 1, expiresAt: -1 });
export const Session = model('Session', session);
export type Login = InstanceType<typeof Session>;
const token = new Schema(
  {
    version: revision,
    owner,
    purpose: { ...required, enum: ['verify', 'reset', 'account'] },
    epoch: { type: Number, required: true },
    hash: { ...required, unique: true },
    expiresAt: expiry,
  },
  options,
);
token.index({ owner: 1, purpose: 1 }, { unique: true });
export const Token = model('Token', token);
const scan = new Schema(
  {
    version: revision,
    owner,
    kind: { ...required, enum: ['Email', 'Message', 'URL', 'Screenshot'] },
    ruleVersion: required,
    status: { ...required, enum: ['Completed', 'Partial', 'Unavailable', 'Failed'] },
    score: { type: Number, min: 0, max: 100, default: null },
    severity: { ...required, enum: ['Low', 'Moderate', 'High', 'Critical', 'Unknown'] },
    signals: [String],
    feedback: { type: String, enum: ['helpful', 'inaccurate', 'unclear'] },
    feedbackReviewed: { type: Boolean, default: false },
    plan: [String],
    bookmarked: { type: Boolean, default: false },
    expiresAt: expiry,
  },
  options,
);
scan.index({ owner: 1, createdAt: -1, _id: -1 });
scan.index({ owner: 1, bookmarked: 1, createdAt: -1 });
scan.index({ createdAt: -1, severity: 1 });
export const Scan = model('Scan', scan);
const rule = new Schema(
  {
    version: revision,
    release: { ...required, unique: true },
    indicators: [
      {
        _id: false,
        label: required,
        points: { type: Number, required: true, min: 0, max: 100 },
        pattern: required,
      },
    ],
    digest: required,
    author: Schema.Types.ObjectId,
    reviewer: Schema.Types.ObjectId,
    phase: { type: String, enum: ['draft', 'approved', 'rejected', 'published'] },
  },
  options,
);
rule.index({ phase: 1, createdAt: -1 });
export const RuleSet = model('RuleSet', rule);
const audit = new Schema(
  {
    version: revision,
    actor: { type: Schema.Types.ObjectId },
    target: { type: Schema.Types.ObjectId },
    action: required,
    expiresAt: { ...expiry, default: () => new Date(Date.now() + 90 * 86400000) },
  },
  options,
);
audit.index({ createdAt: -1, _id: -1 });
audit.index({ actor: 1, createdAt: -1 });
export const Audit = model('Audit', audit);
// One counter per provider day shared by all instances. No user or scan data.
export const GeminiUsage = model(
  'GeminiUsage',
  new Schema(
    {
      _id: String,
      used: { type: Number, required: true },
      expiresAt: { type: Date, required: true, expires: 0 },
    },
    { versionKey: false, strict: 'throw' },
  ),
);
export async function connect(uri: string) {
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
    maxPoolSize: 10,
  });
  await Promise.all(Object.values(mongoose.models).map((m) => m.createIndexes()));
}
export async function ready() {
  if (mongoose.connection.readyState !== 1) return false;
  try {
    await mongoose.connection.db!.command({ ping: 1 }, { timeoutMS: 2000 });
    return true;
  } catch {
    return false;
  }
}
