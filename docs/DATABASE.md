# MongoDB data model

[Architecture](ARCHITECTURE.md) · [Security](SECURITY_AND_PRIVACY.md) · [API](API_REFERENCE.md)

These are Mongoose collection names and declared indexes from the released models. No production records or live index catalog were queried. All collections have an identifier. The diagram shows application relationships, which MongoDB does not enforce as foreign keys.

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : owns
  USERS ||--o{ TOKENS : requests
  USERS ||--o{ SCANS : retains
  USERS ||--o{ REPORTS : submits
  SCANS o|--o{ REPORTS : references
  REPORTS ||--o| COMMUNITYPOSTS : projects
  USERS ||--o{ LEARNINGPROGRESSES : tracks
  USERS ||--o{ TICKETS : opens
  USERS ||--o{ NOTICES : receives
  USERS ||--o| ADMINBOOTSTRAPS : establishes
  RULESETS o|--o| POLICIES : activates
```

## Identity and scans

[Core schemas](../backend/src/database.ts) use timestamps and strict fields for most records. The tables highlight important indexes. A TTL index schedules asynchronous expiry. Code also checks expiry on time-sensitive reads.

| Collection        | Data and relationships                                                                                                                                                      | Important indexes or retention                                                              |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `users`           | Normalized email, password hash, name, role, verification and operator status, suspension, epoch, preferences, encrypted TOTP, last accepted step and hashed recovery codes | Unique email. Roles are `user` and `admin`. Changing epoch invalidates older sessions.      |
| `sessions`        | Owner, digest, challenge or active stage, epoch, browser class, seen and expiry times                                                                                       | Unique hash, owner + expiry, TTL                                                            |
| `tokens`          | Owner, purpose, digest, epoch, expiry for account proofs                                                                                                                    | Unique hash and unique owner + purpose, TTL                                                 |
| `adminbootstraps` | Singleton identifier and owner of initial grant                                                                                                                             | Unique identifier, no TTL. The guard outlives audit expiry.                                 |
| `scans`           | Owner, kind, rule version, status, nullable score, severity, signal labels, plan, bookmark and optional feedback                                                            | Owner + creation time + ID, owner + bookmark + creation time, creation time + severity, TTL |
| `audits`          | Action, optional actor and target identifiers                                                                                                                               | Creation time + ID, actor + creation time, 90-day default TTL                               |
| `rulesets`        | Release, digest, indicators, author, reviewer and phase                                                                                                                     | Unique release, phase + creation time                                                       |
| `geminiusages`    | Day identifier, count and expiry for optional quota reservations                                                                                                            | Unique day ID and TTL. No personal content.                                                 |
| `policies`        | Application key, active ruleset reference and AI/report flags                                                                                                               | Unique key. Flags alone cannot configure providers.                                         |

The [preference model](../backend/src/member/profile.ts) supports Session only, 30 days and 90 days. Disabled history and Session only skip persisted scan summaries. Shortening retention can shorten existing expiry, and disabling retention removes saved rows. Saving checks the preference revision inside a transaction. Source images, message bodies and transcripts are excluded from scan history.

## Member data

| Collection           | Data and relationships                                                                                                                | Important indexes or retention                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `reports`            | Owner, title, description, category, platform, consent time, publication choice, optional evidence ID, fingerprint, moderation status | Unique owner + fingerprint, owner/status timelines, 90-day default TTL |
| `communityposts`     | Approved projection with source identifier, category and platform                                                                     | Unique source, creation time + category, 90-day default TTL            |
| `tickets`            | Owner, subject, category, consent, status and embedded member/staff messages                                                          | Owner/status timelines, 90-day default TTL                             |
| `notices`            | Owner, title, kind and unread state                                                                                                   | Owner + unread + creation time, 30-day default TTL                     |
| `lessons`            | Item key, title, reading and publication status                                                                                       | Unique item                                                            |
| `learningprogresses` | Owner and item key, saved state, completion time and optional score                                                                   | Unique owner + item, completion time                                   |

[Member records](../backend/src/member/records.ts) separate private submissions from community projections. [Learning progress](../backend/src/member/learning.ts) uses item keys for content and activities. [Governance](../backend/src/admin/governance.ts) links the singleton policy to a released rule set.

## Operating boundaries

Development uses `scamshield` on an authorized replica set or development Atlas database. Production validation requires an Atlas SRV URI selecting `scamshield_production`. Use separate access credentials. Server startup explicitly creates model indexes. Initial provisioning depends on the unique email index and transactional writes. Database backups and actual installed indexes are outside this documentation review.
