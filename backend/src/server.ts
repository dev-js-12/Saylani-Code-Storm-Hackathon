import { createApp } from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';
import { startRainAlertScheduler } from './modules/weather/weather-preference.service';
import { logger } from './utils/logger';

async function bootstrap() {
  await connectDatabase();
  const app = createApp();
  app.listen(env.PORT, () => {
    logger.info(`WaterWatch AI API listening on port ${env.PORT}`);
    startRainAlertScheduler();
  });
}

bootstrap().catch((error) => {
  logger.error('Failed to start server', error);
  process.exit(1);
});
