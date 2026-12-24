import { z } from 'zod';
import { ReportCategory, ReportPriority, ReportStatus } from '../../types/enums';

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');

export const adminReportIdParamSchema = z.object({
  id: objectId,
});

export const adminListQuerySchema = z.object({
  status: z.nativeEnum(ReportStatus).optional(),
  category: z.nativeEnum(ReportCategory).optional(),
  priority: z.nativeEnum(ReportPriority).optional(),
  assignedTo: objectId.optional(),
  search: z.string().trim().max(120).optional(),
  from: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid from date')
    .optional(),
  to: z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid to date')
    .optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  sort: z.enum(['createdAt', 'priority', 'status']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const reviewReportSchema = z.object({
  category: z.nativeEnum(ReportCategory).optional(),
  priority: z.nativeEnum(ReportPriority).optional(),
  adminNotes: z.string().trim().max(2000).optional(),
  acceptAiSuggestion: z.boolean().optional(),
  requestInformation: z.boolean().optional(),
  reason: z.string().trim().min(3).max(1000).default('Admin reviewed report'),
});

export const updateStatusSchema = z.object({
  status: z.nativeEnum(ReportStatus),
  reason: z.string().trim().min(3).max(1000),
  duplicateOf: objectId.optional(),
});

export const assignReportSchema = z.object({
  workerId: objectId,
  notes: z.string().trim().max(2000).optional(),
  reason: z.string().trim().min(3).max(1000).default('Assigned to field worker'),
});
