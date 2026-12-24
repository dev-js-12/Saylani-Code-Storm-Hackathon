import { createApp } from '../src/app';
import { connectDatabase } from '../src/config/db';

const app = createApp();
let databaseReady: Promise<unknown> | null = null;

async function ensureDatabase() {
  if (!databaseReady) {
    databaseReady = connectDatabase().catch((error) => {
      databaseReady = null;
      throw error;
    });
  }
  await databaseReady;
}

export default async function handler(req: unknown, res: unknown) {
  await ensureDatabase();
  return (app as unknown as (request: unknown, response: unknown) => unknown)(req, res);
}
