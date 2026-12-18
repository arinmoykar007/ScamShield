import mongoose from 'mongoose';
import { createApp } from './app';
import { configuration, log } from './config';
import { connect } from './database';
import { startupDiagnostic } from './startup';
let stage = 'configuration';
async function start() {
  const config = configuration(process.env);
  stage = 'MongoDB connection';
  await connect(config.uri, !config.production);
  stage = 'application';
  const app = createApp(config);
  const host = config.production ? '0.0.0.0' : '127.0.0.1';
  const server = app.listen(config.port, host, () => log.info('listening'));
  function shutdown() {
    const force = setTimeout(() => process.exit(1), 10000);
    force.unref();
    server.close(async () => {
      await mongoose.disconnect();
      clearTimeout(force);
    });
  }
  server.on('error', (error) => {
    log.error({ stage: 'listener', reason: startupDiagnostic(error) }, 'Startup failed');
    process.exitCode = 1;
    shutdown();
  });
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}
start().catch(async (error) => {
  if (stage === 'MongoDB connection' && mongoose.connection.readyState === 1)
    stage = 'index initialization';
  log.error({ stage, reason: startupDiagnostic(error) }, 'Startup failed');
  await mongoose.disconnect();
  process.exitCode = 1;
});
