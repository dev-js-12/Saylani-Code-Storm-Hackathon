import { z } from 'zod';
import {
  DonationReviewStatus,
  InvitationStatus,
  NGOActivityStatus,
  NGOParticipationStatus,
  NGOVerificationStatus,
  ReportCategory,
} from '../../types/enums';

export const invitationSchema = z.object({
  organizationName: z.string().trim().min(2).max(120),
  contactEmail: z.string().trim().email().toLowerCase(),
  expiresInDays: z.coerce.number().int().min(1).max(30).optional(),
});

export const invitationQuerySchema = z.object({
  status: z.nativeEnum(InvitationStatus).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const ngoListQuerySchema = z.object({
  status: z.nativeEnum(NGOVerificationStatus).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const idParamSchema = z.object({
  id: z.string().min(1),
});

export const tokenParamSchema = z.object({
  token: z.string().min(16),
});

export const slugParamSchema = z.object({
  slug: z.string().min(1),
});

export const reviewNgoSchema = z.object({
  status: z.nativeEnum(NGOVerificationStatus),
  notes: z.string().trim().max(1000).optional(),
});

export const shareReportSchema = z.object({
  ngoIds: z.array(z.string().min(1)).min(1),
  instructions: z.string().trim().max(2000).optional(),
});

export const reviewActivitySchema = z.object({
  status: z.enum([NGOActivityStatus.VERIFIED, NGOActivityStatus.CORRECTION_REQUESTED]),
  feedback: z.string().trim().max(1000).optional(),
});

export const reviewDonationSchema = z.object({
  status: z.enum([DonationReviewStatus.APPROVED, DonationReviewStatus.REJECTED]),
  notes: z.string().trim().max(1000).optional(),
});

export const registerNgoSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z
    .string()
    .min(8)
    .max(72)
    .regex(/[A-Z]/)
    .regex(/[a-z]/)
    .regex(/[0-9]/),
  phone: z.string().trim().min(7).max(20).optional(),
  description: z.string().trim().max(2000).optional(),
  mission: z.string().trim().max(2000).optional(),
  website: z.string().trim().max(200).optional(),
  address: z.string().trim().max(240).optional(),
  serviceAreas: z.union([z.array(z.string()), z.string()]).optional(),
  supportedCategories: z.union([z.array(z.nativeEnum(ReportCategory)), z.nativeEnum(ReportCategory)]).optional(),
});

export const organizationSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  mission: z.string().trim().max(2000).optional(),
  phone: z.union([z.string().trim().min(7).max(20), z.literal('')]).optional(),
  website: z.string().trim().max(200).optional(),
  address: z.string().trim().max(240).optional(),
  serviceAreas: z.array(z.string()).optional(),
  supportedCategories: z.array(z.nativeEnum(ReportCategory)).optional(),
  showPublicLocation: z.coerce.boolean().optional(),
  publicLatitude: z.coerce.number().min(-90).max(90).optional(),
  publicLongitude: z.coerce.number().min(-180).max(180).optional(),
});

export const donationSchema = z.object({
  bankName: z.string().trim().min(2).max(120),
  accountTitle: z.string().trim().min(2).max(120),
  accountNumber: z.string().trim().min(4).max(40),
  iban: z.string().trim().max(40).optional(),
  instructions: z.string().trim().max(1000).optional(),
  paymentLinks: z.array(z.string().url()).optional(),
});

export const respondSchema = z.object({
  action: z.enum(['ACCEPT', 'DECLINE']),
  note: z.string().trim().max(2000).optional(),
});

export const participationUpdateSchema = z.object({
  status: z.enum([
    NGOParticipationStatus.IN_PROGRESS,
    NGOParticipationStatus.COMPLETED,
    NGOParticipationStatus.CANCELLED,
  ]),
  note: z.string().trim().max(2000).optional(),
});

export const activityCreateSchema = z.object({
  reportId: z.string().min(1),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(2000),
});

export const activityUpdateSchema = z.object({
  progress: z.coerce.number().min(0).max(100).optional(),
  note: z.string().trim().max(1000).optional(),
  submit: z.coerce.boolean().optional(),
});

export const publicNgoQuerySchema = z.object({
  search: z.string().trim().max(80).optional(),
  category: z.nativeEnum(ReportCategory).optional(),
  area: z.string().trim().max(80).optional(),
});

export const reportIdParamSchema = z.object({
  id: z.string().min(1),
});
