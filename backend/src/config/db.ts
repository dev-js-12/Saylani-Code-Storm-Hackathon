import mongoose from 'mongoose';
import { env } from './env';
import { logger } from '../utils/logger';
import '../models';

export async function ensureIndexes(): Promise<void> {
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
}

export async function connectDatabase(uri = env.MONGO_URI): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);

  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  const serverless = Boolean(process.env.VERCEL);
  const connection = await mongoose.connect(uri, {
    autoIndex: !serverless,
    maxPoolSize: serverless ? 5 : 10,
    serverSelectionTimeoutMS: 8000,
  });

  if (!serverless) {
    await ensureIndexes();
  }
  logger.info(`MongoDB connected: ${connection.connection.host}/${connection.connection.name}`);
  return connection;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseState(): string {
  const states: Record<number, string> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] ?? 'unknown';
}
