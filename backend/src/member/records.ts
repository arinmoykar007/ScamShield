import { model, Schema } from 'mongoose';
import { options, owner, required, revision } from '../database';
const ttl = (days: number) => ({
  type: Date,
  default: () => new Date(Date.now() + days * 86400000),
  expires: 0,
});
const report = new Schema(
  {
    version: revision,
    owner,
    title: { ...required, maxLength: 120 },
    description: { ...required, maxLength: 2000 },
    category: required,
    platform: required,
    evidenceId: Schema.Types.ObjectId,
    consentAt: { type: Date, required: true },
    publish: { type: Boolean, required: true },
    status: {
      ...required,
      enum: ['pending', 'rejected', 'published', 'removed'],
      default: 'pending',
    },
    fingerprint: required,
    expiresAt: ttl(90),
  },
  options,
);
report.index({ owner: 1, fingerprint: 1 }, { unique: true });
report.index({ owner: 1, createdAt: -1 });
report.index({ status: 1, createdAt: -1 });
export const Report = model('Report', report);
const post = new Schema(
  {
    version: revision,
    source: { ...required, unique: true },
    category: required,
    platform: required,
    expiresAt: ttl(90),
  },
  options,
);
post.index({ createdAt: -1, category: 1 });
export const Post = model('CommunityPost', post);
const ticket = new Schema(
  {
    version: revision,
    owner,
    subject: { ...required, maxLength: 120 },
    category: required,
    status: { ...required, enum: ['open', 'resolved'], default: 'open' },
    emailConsent: { type: Boolean, default: false },
    messages: [
      {
        _id: false,
        staff: Boolean,
        text: { ...required, maxLength: 2000 },
        date: { type: Date, default: Date.now },
      },
    ],
    expiresAt: ttl(90),
  },
  options,
);
ticket.index({ owner: 1, createdAt: -1 });
ticket.index({ status: 1, createdAt: -1 });
export const Ticket = model('Ticket', ticket);
const notice = new Schema(
  {
    version: revision,
    owner,
    title: required,
    kind: required,
    unread: { type: Boolean, default: true },
    expiresAt: ttl(30),
  },
  options,
);
notice.index({ owner: 1, unread: 1, createdAt: -1 });
export const Notice = model('Notice', notice);
export const live = () => ({ expiresAt: { $gt: new Date() } });
