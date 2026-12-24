import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  CLOUDINARY_FOLDER: z.string().optional().default('waterwatch'),
  AI_PROVIDER: z.string().optional().default('openrouter'),
  AI_API_KEY: z.string().optional().default(''),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().optional().default('gemini-3.5-flash-lite'),
  OPENROUTER_API_KEY: z.string().optional().default(''),
  OPENROUTER_MODEL: z.string().optional().default('openrouter/free'),
  AI_MODEL: z.string().optional().default('openrouter/free'),
  RAIN_ALERT_INTERVAL_MINUTES: z.coerce.number().positive().default(30),
  RAIN_ALERT_PROBABILITY_THRESHOLD: z.coerce.number().min(0).max(100).default(60),
  RAIN_ALERT_PRECIP_MM: z.coerce.number().min(0).default(2),
  RAIN_ALERT_COOLDOWN_HOURS: z.coerce.number().positive().default(6),
  WEATHER_PROVIDER: z.string().optional().default('open-meteo'),
  OPEN_METEO_BASE_URL: z.string().optional().default('https://api.open-meteo.com/v1/forecast'),
  CLIENT_URL: z.string().optional().default('http://localhost:3000'),
  MAX_IMAGE_SIZE_MB: z.coerce.number().positive().default(5),
  DUPLICATE_RADIUS_METERS: z.coerce.number().positive().default(400),
  DUPLICATE_WINDOW_HOURS: z.coerce.number().positive().default(72),
  SEED_CITIZEN_EMAIL: z.string().optional().default('yosef.c@example.com'),
  SEED_CITIZEN_PASSWORD: z.string().optional().default('Citizen@123'),
  SEED_ADMIN_EMAIL: z.string().optional().default('tina.r@example.net'),
  SEED_ADMIN_PASSWORD: z.string().optional().default('Admin@123'),
  SEED_WORKER_EMAIL: z.string().optional().default('walter.e@example.net'),
  SEED_WORKER_PASSWORD: z.string().optional().default('Worker@123'),
});

export type Env = z.infer<typeof envSchema> & {
  geminiApiKey: string;
  openRouterApiKey: string;
  isCloudinaryConfigured: boolean;
  isGeminiConfigured: boolean;
  isOpenRouterConfigured: boolean;
  corsOrigins: string[];
  maxImageBytes: number;
};

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const data = parsed.data;
  const geminiApiKey = data.GEMINI_API_KEY || (data.AI_PROVIDER === 'gemini' ? data.AI_API_KEY : '');
  const openRouterApiKey = data.OPENROUTER_API_KEY || (data.AI_PROVIDER === 'openrouter' ? data.AI_API_KEY : '');

  return {
    ...data,
    geminiApiKey,
    openRouterApiKey,
    isCloudinaryConfigured: Boolean(
      data.CLOUDINARY_CLOUD_NAME && data.CLOUDINARY_API_KEY && data.CLOUDINARY_API_SECRET
    ),
    isGeminiConfigured: Boolean(geminiApiKey),
    isOpenRouterConfigured: Boolean(openRouterApiKey),
    corsOrigins: data.CLIENT_URL.split(',').map((origin) => origin.trim()).filter(Boolean),
    maxImageBytes: data.MAX_IMAGE_SIZE_MB * 1024 * 1024,
  };
}

export const env = loadEnv();
