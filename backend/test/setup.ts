import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import { beforeAll, afterAll } from 'vitest';
import { connect } from '../src/database';
import { log } from '../src/config';
import { random } from '../src/core';
export const origin = 'http://localhost:5173';
export const config = { production: false, origins: [origin], port: 4000, key: random(), uri: '' };
export function isolated(database: 'scamshield' | 'scamshield_production' = 'scamshield') {
  let db: MongoMemoryReplSet;
  beforeAll(async () => {
    log.level = 'silent';
    db = await MongoMemoryReplSet.create({ binary: { version: '8.0.12' }, replSet: { count: 1 } });
    const uri = db.getUri(database);
    if (!uri.startsWith('mongodb://127.0.0.1:')) throw Error('Test database must be local');
    await connect(uri);
  });
  afterAll(async () => {
    await mongoose.disconnect();
    await db?.stop();
  });
}
