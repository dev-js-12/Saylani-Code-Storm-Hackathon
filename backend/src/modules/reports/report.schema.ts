import { z } from 'zod';
import { ReportCategory, ReportPriority, ReportStatus } from '../../types/enums';

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');

const emptyToUndefined = (value: unknown) => (value === '' || value === null ? undefined : value);

export const createReportSchema = z.object({
  category: z.nativeEnum(ReportCategory),
  description: z.string().trim().min(10).max(2000),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  landmark: z.preprocess(emptyToUndefined, z.string().trim().max(200).optional()),
  citizenPriorityHint: z.preprocess(emptyToUndefined, z.nativeEnum(ReportPriority).optional()),
});

export const reportIdParamSchema = z.object({
  id: objectId,
});

export const listMineQuerySchema = z.object({
  status: z.nativeEnum(ReportStatus).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(10),
});

export const nearbyQuerySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  radiusMeters: z.coerce.number().positive().max(20000).default(2000),
  category: z.nativeEnum(ReportCategory).optional(),
  status: z.nativeEnum(ReportStatus).optional(),
  limit: z.coerce.number().int().positive().max(100).default(50),
});

export const publicReportsQuerySchema = z.object({
  category: z.nativeEnum(ReportCategory).optional(),
  status: z.nativeEnum(ReportStatus).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  radiusMeters: z.coerce.number().positive().max(50000).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(200).default(100),
});

export const citizenInfoSchema = z.object({
  message: z.string().trim().min(5).max(2000),
});
