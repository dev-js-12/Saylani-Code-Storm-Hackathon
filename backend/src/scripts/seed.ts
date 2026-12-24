import bcrypt from 'bcrypt';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { env } from '../config/env';
import { User } from '../models/User';
import { UserRole } from '../types/enums';
import { logger } from '../utils/logger';
import { seedDemoData } from './seed-demo';

async function upsertUser(params: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}) {
  const passwordHash = await bcrypt.hash(params.password, 12);
  await User.findOneAndUpdate(
    { email: params.email },
    {
      name: params.name,
      email: params.email,
      passwordHash,
      role: params.role,
      isActive: true,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  logger.info(`Seeded ${params.role} account: ${params.email}`);
}

async function seed() {
  await connectDatabase();
  await upsertUser({
    name: 'Ayesha Khan',
    email: env.SEED_CITIZEN_EMAIL,
    password: env.SEED_CITIZEN_PASSWORD,
    role: UserRole.CITIZEN,
  });
  await upsertUser({
    name: 'WaterWatch Admin',
    email: env.SEED_ADMIN_EMAIL,
    password: env.SEED_ADMIN_PASSWORD,
    role: UserRole.ADMIN,
  });
  await upsertUser({
    name: 'Imran Field Worker',
    email: env.SEED_WORKER_EMAIL,
    password: env.SEED_WORKER_PASSWORD,
    role: UserRole.FIELD_WORKER,
  });
  await seedDemoData();
  await disconnectDatabase();
}

seed().catch(async (error) => {
  logger.error(error);
  await disconnectDatabase();
  process.exit(1);
});
