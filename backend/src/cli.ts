import { seedLessons } from './member/learning';
import { provision } from './auth/admin';
import mongoose from 'mongoose';
import { configuration } from './config';
import { RuleSet, ready } from './database';
import { release } from './scans/engine';
import { rules } from '../../frontend/src/features/scans/analysis';
import { digest } from './core';

async function run() {
  const c = configuration(process.env);
  const task = process.argv[2];
  if (task === 'bootstrap') {
    if (!c.production || process.argv.length !== 4 || process.argv[3] !== '--confirm')
      throw Error();
    const { bootstrapTerminal } = await import('./auth/bootstrap');
    await bootstrapTerminal(c);
    return;
  }
  if (task === 'ping') {
    if (
      !/^mongodb\+srv:\/\/[^/]+@([a-z0-9-]+\.)+mongodb\.net\/scamshield(?:_production)?(?:\?|$)/i.test(
        c.uri,
      )
    )
      throw Error();
    await mongoose.connect(c.uri, {
      tls: true,
      tlsAllowInvalidCertificates: false,
      tlsAllowInvalidHostnames: false,
      serverSelectionTimeoutMS: 10000,
    });
    if (!(await ready())) throw Error();
    await mongoose.connection
      .db!.collection('users')
      .findOne({}, { projection: { _id: 1 }, maxTimeMS: 4000 });
    console.log('Atlas ping and restricted database read passed');
    return;
  }
  if (task === 'provision' && process.argv[4] === '--confirm') {
    await mongoose.connect(c.uri);
    await provision(process.argv[3]);
    console.log('Administrator provisioned');
    return;
  }
  if (
    task === 'seed' &&
    !c.production &&
    /^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/scamshield$/.test(c.uri)
  ) {
    await mongoose.connect(c.uri);
    const indicators = rules.map(([label, points, re]) => ({
      label,
      points,
      pattern: re.toString(),
    }));
    await RuleSet.createIndexes();
    await RuleSet.updateOne(
      { release },
      { $setOnInsert: { indicators, digest: digest(JSON.stringify(indicators)) } },
      { upsert: true, runValidators: true },
    );
    await seedLessons();
    console.log('Local rule and learning fixtures ready');
    return;
  }
  throw Error();
}
run()
  .catch(() => {
    console.error(
      'Operation failed. Check task, configuration, database access and prerequisites.',
    );
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
