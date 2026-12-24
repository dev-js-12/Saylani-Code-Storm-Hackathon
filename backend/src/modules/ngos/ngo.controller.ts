import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import {
  createActivity,
  createInvitation,
  getAdminNgo,
  getNgoDashboard,
  getNgoReport,
  getOwnDonation,
  getOwnOrganization,
  getPublicNgo,
  listActivities,
  listAdminNgos,
  listInvitations,
  listNgoReports,
  listPublicNgos,
  previewInvitation,
  registerNgo,
  respondToReport,
  reviewActivity,
  reviewDonation,
  reviewNgo,
  revokeInvitation,
  shareReportWithNgos,
  updateActivity,
  updateOrganization,
  updateParticipation,
  upsertDonation,
} from './ngo.service';
import { ReportCategory } from '../../types/enums';

function asStringArray(value: unknown): string[] | undefined {
  if (!value) return undefined;
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return value.split(',').map((item) => item.trim()).filter(Boolean);
    }
  }
  return undefined;
}

export const postInvitation = asyncHandler(async (req: Request, res: Response) => {
  const result = await createInvitation(req.user!.id, req.body, {
    requestOrigin: typeof req.headers.origin === 'string' ? req.headers.origin : undefined,
    referer: typeof req.headers.referer === 'string' ? req.headers.referer : undefined,
  });
  return sendSuccess(res, 201, 'Invitation created', result);
});

export const getInvitations = asyncHandler(async (req: Request, res: Response) => {
  const result = await listInvitations(req.query as never);
  return sendSuccess(res, 200, 'Invitations retrieved', result.items, result.meta);
});

export const postRevokeInvitation = asyncHandler(async (req: Request, res: Response) => {
  const invitation = await revokeInvitation(req.params.id);
  return sendSuccess(res, 200, 'Invitation revoked', invitation);
});

export const getAdminNgos = asyncHandler(async (req: Request, res: Response) => {
  const result = await listAdminNgos(req.query as never);
  return sendSuccess(res, 200, 'NGOs retrieved', result.items, result.meta);
});

export const getAdminNgoById = asyncHandler(async (req: Request, res: Response) => {
  const result = await getAdminNgo(req.params.id);
  return sendSuccess(res, 200, 'NGO details', result);
});

export const patchAdminNgo = asyncHandler(async (req: Request, res: Response) => {
  const ngo = await reviewNgo(req.params.id, req.user!.id, req.body);
  return sendSuccess(res, 200, 'NGO review updated', ngo);
});

export const postShareReport = asyncHandler(async (req: Request, res: Response) => {
  const result = await shareReportWithNgos(req.user!.id, req.params.id, req.body);
  return sendSuccess(res, 200, 'Report shared with NGOs', result);
});

export const patchActivityReview = asyncHandler(async (req: Request, res: Response) => {
  const activity = await reviewActivity(req.params.id, req.user!.id, req.body);
  return sendSuccess(res, 200, 'Activity reviewed', activity);
});

export const patchDonationReview = asyncHandler(async (req: Request, res: Response) => {
  const donation = await reviewDonation(req.params.id, req.user!.id, req.body);
  return sendSuccess(res, 200, 'Donation details reviewed', donation);
});

export const getInvitationPreview = asyncHandler(async (req: Request, res: Response) => {
  const invitation = await previewInvitation(req.params.token);
  return sendSuccess(res, 200, 'Invitation is valid', invitation);
});

export const postNgoRegister = asyncHandler(async (req: Request, res: Response) => {
  const result = await registerNgo(req.params.token, {
    ...req.body,
    serviceAreas: asStringArray(req.body.serviceAreas),
    supportedCategories: asStringArray(req.body.supportedCategories) as ReportCategory[] | undefined,
    logo: req.file,
  });
  return sendSuccess(res, 201, 'NGO registration completed', result);
});

export const getDashboard = asyncHandler(async (req: Request, res: Response) => {
  const data = await getNgoDashboard(req.user!.id);
  return sendSuccess(res, 200, 'NGO dashboard', data);
});

export const getAvailableReports = asyncHandler(async (req: Request, res: Response) => {
  const data = await listNgoReports(req.user!.id, 'available');
  return sendSuccess(res, 200, 'Available reports', data);
});

export const getAssignedReports = asyncHandler(async (req: Request, res: Response) => {
  const data = await listNgoReports(req.user!.id, 'assigned');
  return sendSuccess(res, 200, 'Assigned reports', data);
});

export const getSharedReport = asyncHandler(async (req: Request, res: Response) => {
  const data = await getNgoReport(req.user!.id, req.params.id);
  return sendSuccess(res, 200, 'Shared report', data);
});

export const postRespond = asyncHandler(async (req: Request, res: Response) => {
  const data = await respondToReport(req.user!.id, req.params.id, req.body);
  return sendSuccess(res, 200, 'Participation updated', data);
});

export const patchParticipation = asyncHandler(async (req: Request, res: Response) => {
  const data = await updateParticipation(req.user!.id, req.params.id, req.body);
  return sendSuccess(res, 200, 'Participation progress updated', data);
});

export const getOrganization = asyncHandler(async (req: Request, res: Response) => {
  const data = await getOwnOrganization(req.user!.id);
  return sendSuccess(res, 200, 'Organization profile', data);
});

export const patchOrganization = asyncHandler(async (req: Request, res: Response) => {
  const data = await updateOrganization(req.user!.id, req.body, req.file);
  return sendSuccess(res, 200, 'Organization profile updated', data);
});

export const getDonation = asyncHandler(async (req: Request, res: Response) => {
  const data = await getOwnDonation(req.user!.id);
  return sendSuccess(res, 200, 'Donation details', data);
});

export const putDonation = asyncHandler(async (req: Request, res: Response) => {
  const data = await upsertDonation(req.user!.id, req.body);
  return sendSuccess(res, 200, 'Donation details submitted for review', data);
});

export const getActivities = asyncHandler(async (req: Request, res: Response) => {
  const data = await listActivities(req.user!.id);
  return sendSuccess(res, 200, 'Activities', data);
});

export const postActivity = asyncHandler(async (req: Request, res: Response) => {
  const data = await createActivity(req.user!.id, req.body);
  return sendSuccess(res, 201, 'Activity created', data);
});

export const patchActivity = asyncHandler(async (req: Request, res: Response) => {
  const data = await updateActivity(req.user!.id, req.params.id, req.body, req.file);
  return sendSuccess(res, 200, 'Activity updated', data);
});

export const getPublicDirectory = asyncHandler(async (req: Request, res: Response) => {
  const data = await listPublicNgos(req.query as never);
  return sendSuccess(res, 200, 'Verified NGOs', data);
});

export const getPublicProfile = asyncHandler(async (req: Request, res: Response) => {
  const data = await getPublicNgo(req.params.slug);
  return sendSuccess(res, 200, 'NGO profile', data);
});
