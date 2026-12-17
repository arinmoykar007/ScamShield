import mongoose from 'mongoose';
import { createApp } from './app';
import { configuration, log } from './config';
import { connect } from './database';
async function start() {
  const config = configuration(process.env);
  await connect(config.uri);
  const app = createApp(config);
  const server = app.listen(config.port, '127.0.0.1', () => log.info('listening'));
  function shutdown() {
    const force = setTimeout(() => process.exit(1), 10000);
    force.unref();
    server.close(async () => {
      await mongoose.disconnect();
      clearTimeout(force);
    });
  }
  server.on('error', () => {
    log.error('listener failed');
    process.exitCode = 1;
    shutdown();
  });
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}
start().catch(async () => {
  log.error('Startup failed. Check configuration, connectivity and indexes.');
  await mongoose.disconnect();
  process.exitCode = 1;
});
