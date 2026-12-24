import { z } from 'zod';
import { AssignmentStatus } from '../../types/enums';

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Invalid id');

export const assignmentIdParamSchema = z.object({
  id: objectId,
});

export const listAssignmentsQuerySchema = z.object({
  status: z.nativeEnum(AssignmentStatus).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(10),
});

export const updateAssignmentStatusSchema = z.object({
  status: z.enum([AssignmentStatus.ACCEPTED, AssignmentStatus.IN_PROGRESS]),
  reason: z.string().trim().min(3).max(1000).default('Field worker updated assignment'),
});

export const progressNoteSchema = z.object({
  note: z.string().trim().min(3).max(2000),
});

export const completionSchema = z.object({
  completionReport: z.string().trim().min(10).max(4000),
});

export const evidenceQuerySchema = z.object({
  kind: z.enum(['before', 'after']).default('after'),
});
