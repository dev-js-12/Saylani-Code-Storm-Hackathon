import { z } from 'zod';
import { ProjectStatus, ReportCategory, SponsorshipStatus } from '../../types/enums';

export const projectQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.nativeEnum(ReportCategory).optional(),
  area: z.string().trim().optional(),
  status: z.nativeEnum(ProjectStatus).optional(),
  ngo: z.string().trim().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(12),
});

export const projectCreateSchema = z.object({
  title: z.string().trim().min(4).max(160),
  description: z.string().trim().min(20).max(4000),
  problem: z.string().trim().min(10).max(2000),
  solution: z.string().trim().min(10).max(2000),
  category: z.nativeEnum(ReportCategory),
  locationName: z.string().trim().min(2).max(120),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  serviceArea: z.string().trim().min(2).max(120),
  budgetPkr: z.coerce.number().min(0),
  durationDays: z.coerce.number().int().min(1),
  expectedImpact: z.string().trim().min(10).max(2000),
  timeline: z.string().trim().min(4).max(240),
});

export const projectUpdateSchema = projectCreateSchema.partial();

export const projectReviewSchema = z.object({
  status: z.nativeEnum(ProjectStatus),
  notes: z.string().trim().max(1000).optional(),
});

export const sponsorshipCreateSchema = z.object({
  projectId: z.string().min(1),
  amountProposed: z.coerce.number().min(1),
  message: z.string().trim().min(8).max(2000),
});

export const sponsorshipRespondSchema = z.object({
  action: z.enum(['ACCEPT', 'DECLINE', 'DISCUSS']),
  response: z.string().trim().max(2000).optional(),
});

export const sponsorshipReceiptSchema = z.object({
  amountReceived: z.coerce.number().min(1),
  notes: z.string().trim().max(2000).optional(),
});

export const sponsorshipReviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  notes: z.string().trim().max(1000).optional(),
  recognitionApproved: z.coerce.boolean().optional(),
});

export const sponsorshipQuerySchema = z.object({
  status: z.nativeEnum(SponsorshipStatus).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
});

export const idParamSchema = z.object({ id: z.string().min(1) });

export const businessProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  contactPerson: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  website: z.string().trim().max(200).optional(),
  address: z.string().trim().min(5).max(240).optional(),
  publicRecognition: z.coerce.boolean().optional(),
});

export const adminProjectQuerySchema = z.object({
  status: z.nativeEnum(ProjectStatus).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(20),
});
