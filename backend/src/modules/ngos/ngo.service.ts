import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { Types } from 'mongoose';
import { env } from '../../config/env';
import { NGO } from '../../models/NGO';
import { NGOActivity } from '../../models/NGOActivity';
import { NGODonationDetails } from '../../models/NGODonationDetails';
import { NGOInvitation } from '../../models/NGOInvitation';
import { NGOParticipation } from '../../models/NGOParticipation';
import { NGOProject } from '../../models/NGOProject';
import { Report } from '../../models/Report';
import { Sponsorship } from '../../models/Sponsorship';
import { User } from '../../models/User';
import { uploadImageBuffer } from '../../services/cloudinary.service';
import {
  DonationReviewStatus,
  InvitationStatus,
  NGOActivityStatus,
  NGOParticipationStatus,
  NGOVerificationStatus,
  ProjectStatus,
  ReportCategory,
  ReportPriority,
  ReportStatus,
  SponsorshipStatus,
  UserRole,
} from '../../types/enums';
import { ApiError } from '../../utils/ApiError';
import { paginationMeta } from '../../utils/apiResponse';
import { serializeNgoReport } from '../reports/report.access';
import { publicUser, signToken } from '../auth/auth.service';
import { createNotification } from '../notifications/notification.service';

function hashToken(token: string) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function slugify(name: string) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'ngo';
  return `${base}-${crypto.randomBytes(2).toString('hex')}`;
}

function originFromHeader(value?: string) {
  if (!value) return undefined;
  try {
    return new URL(value).origin;
  } catch {
    return undefined;
  }
}

export function frontendOrigin(requestOrigin?: string, referer?: string) {
  const candidates = [originFromHeader(requestOrigin), originFromHeader(referer)].filter(
    (value): value is string => Boolean(value)
  );
  for (const origin of candidates) {
    if (env.corsOrigins.includes(origin)) return origin;
  }
  return env.corsOrigins.find((origin) => origin.includes(':3001')) || env.corsOrigins[0] || 'http://localhost:3001';
}

async function expireStaleInvitations() {
  await NGOInvitation.updateMany(
    { status: InvitationStatus.PENDING, expiresAt: { $lte: new Date() } },
    { status: InvitationStatus.EXPIRED }
  );
}

export async function createInvitation(
  adminId: string,
  input: { organizationName: string; contactEmail: string; expiresInDays?: number },
  origin?: { requestOrigin?: string; referer?: string }
) {
  await expireStaleInvitations();
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + (input.expiresInDays ?? 7) * 24 * 60 * 60 * 1000);
  const invitation = await NGOInvitation.create({
    organizationName: input.organizationName,
    contactEmail: input.contactEmail,
    tokenHash: hashToken(token),
    expiresAt,
    invitedBy: adminId,
  });

  return {
    invitation,
    token,
    inviteUrl: `${frontendOrigin(origin?.requestOrigin, origin?.referer)}/ngo/register/${token}`,
  };
}

export async function listInvitations(query: { status?: InvitationStatus; page: number; limit: number }) {
  await expireStaleInvitations();
  const filter = query.status ? { status: query.status } : {};
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    NGOInvitation.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    NGOInvitation.countDocuments(filter),
  ]);
  return { items, meta: paginationMeta(query.page, query.limit, total) };
}

export async function revokeInvitation(id: string) {
  const invitation = await NGOInvitation.findById(id);
  if (!invitation) throw new ApiError(404, 'Invitation not found');
  if (invitation.status !== InvitationStatus.PENDING) {
    throw new ApiError(400, 'Only pending invitations can be revoked');
  }
  invitation.status = InvitationStatus.REVOKED;
  await invitation.save();
  return invitation;
}

export async function previewInvitation(token: string) {
  await expireStaleInvitations();
  const invitation = await NGOInvitation.findOne({ tokenHash: hashToken(token) });
  if (!invitation) throw new ApiError(404, 'Invitation not found');
  if (invitation.status !== InvitationStatus.PENDING) {
    throw new ApiError(400, `Invitation is ${invitation.status.toLowerCase()}`);
  }
  return {
    organizationName: invitation.organizationName,
    contactEmail: invitation.contactEmail,
    expiresAt: invitation.expiresAt,
    status: invitation.status,
  };
}

export async function registerNgo(token: string, input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  description?: string;
  mission?: string;
  website?: string;
  address?: string;
  serviceAreas?: string[];
  supportedCategories?: ReportCategory[];
  logo?: Express.Multer.File;
}) {
  await expireStaleInvitations();
  const invitation = await NGOInvitation.findOne({ tokenHash: hashToken(token) });
  if (!invitation || invitation.status !== InvitationStatus.PENDING) {
    throw new ApiError(400, 'This invitation is invalid, expired, or already used');
  }

  const existing = await User.findOne({ email: input.email });
  if (existing) throw new ApiError(409, 'An account with this email already exists');

  let logoUrl: string | undefined;
  let logoPublicId: string | undefined;
  if (input.logo) {
    const uploaded = await uploadImageBuffer(input.logo.buffer, 'ngo-logos');
    logoUrl = uploaded.url;
    logoPublicId = uploaded.publicId;
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    phone: input.phone,
    role: UserRole.NGO,
  });

  const ngo = await NGO.create({
    userId: user._id,
    name: invitation.organizationName,
    slug: slugify(invitation.organizationName),
    logoUrl,
    logoPublicId,
    description: input.description,
    mission: input.mission,
    contactEmail: invitation.contactEmail,
    phone: input.phone,
    website: input.website,
    address: input.address,
    serviceAreas: input.serviceAreas ?? [],
    supportedCategories: input.supportedCategories ?? [],
    verificationStatus: NGOVerificationStatus.PENDING,
  });

  invitation.status = InvitationStatus.ACCEPTED;
  invitation.acceptedAt = new Date();
  invitation.acceptedNgoId = ngo._id as Types.ObjectId;
  await invitation.save();

  const jwt = signToken({ id: user.id, email: user.email, role: user.role });
  return { user: publicUser(user), token: jwt, ngo };
}

async function requireNgoForUser(userId: string) {
  const ngo = await NGO.findOne({ userId });
  if (!ngo) throw new ApiError(404, 'NGO profile not found');
  return ngo;
}

async function ngoWorkSummary(ngoId: Types.ObjectId) {
  const [projects, participations] = await Promise.all([
    NGOProject.find({ ngoId }).sort({ updatedAt: -1 }).limit(12).select('title status locationName budgetPkr progress'),
    NGOParticipation.find({
      ngoId,
      status: { $in: [NGOParticipationStatus.ACCEPTED, NGOParticipationStatus.IN_PROGRESS, NGOParticipationStatus.COMPLETED] },
    })
      .sort({ updatedAt: -1 })
      .limit(12)
      .populate('reportId', 'referenceCode title category status priority landmark'),
  ]);
  return {
    projects: projects.map((project) => ({
      id: project.id,
      title: project.title,
      status: project.status,
      locationName: project.locationName,
      budgetPkr: project.budgetPkr,
      progress: project.progress,
    })),
    reports: participations.map((item) => {
      const report = item.reportId as unknown as {
        id?: string;
        referenceCode?: string;
        title?: string;
        category?: string;
        status?: string;
        priority?: string;
        landmark?: string;
      } | null;
      return {
        id: item.id,
        status: item.status,
        reportId: report && 'referenceCode' in (report || {}) ? String((report as { id?: string }).id || item.reportId) : String(item.reportId),
        referenceCode: report?.referenceCode ?? null,
        title: report?.title ?? report?.landmark ?? report?.category ?? 'Report',
        category: report?.category ?? null,
        reportStatus: report?.status ?? null,
        priority: report?.priority ?? null,
      };
    }),
  };
}

export async function listAdminNgos(query: { status?: NGOVerificationStatus; page: number; limit: number }) {
  const filter = query.status ? { verificationStatus: query.status } : {};
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    NGO.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).populate('userId', 'name email isActive'),
    NGO.countDocuments(filter),
  ]);
  const data = await Promise.all(
    items.map(async (ngo) => ({
      ...ngo.toObject(),
      id: ngo.id,
      work: await ngoWorkSummary(ngo._id as Types.ObjectId),
    }))
  );
  return { items: data, meta: paginationMeta(query.page, query.limit, total) };
}

export async function getAdminNgo(id: string) {
  const ngo = await NGO.findById(id).populate('userId', 'name email phone isActive');
  if (!ngo) throw new ApiError(404, 'NGO not found');
  const [donation, activities, participations, work] = await Promise.all([
    NGODonationDetails.findOne({ ngoId: ngo._id }),
    NGOActivity.find({ ngoId: ngo._id }).sort({ createdAt: -1 }).limit(20),
    NGOParticipation.find({ ngoId: ngo._id }).sort({ createdAt: -1 }).limit(20).populate('reportId', 'referenceCode title category status priority landmark'),
    ngoWorkSummary(ngo._id as Types.ObjectId),
  ]);
  return { ngo, donation, activities, participations, work };
}

const OPEN_REPORT_STATUSES: ReportStatus[] = [
  ReportStatus.SUBMITTED,
  ReportStatus.UNDER_REVIEW,
  ReportStatus.ASSIGNED,
  ReportStatus.IN_PROGRESS,
];

export async function notifyVerifiedNgosOfPriorityReport(report: {
  id?: string;
  referenceCode: string;
  priority: string;
  status: string;
}) {
  if (!report.id) return;
  if (report.priority !== ReportPriority.HIGH) return;
  if (!OPEN_REPORT_STATUSES.includes(report.status as ReportStatus)) return;
  const ngos = await NGO.find({ verificationStatus: NGOVerificationStatus.VERIFIED }).select('userId name');
  await Promise.all(
    ngos.map((ngo) =>
      createNotification({
        userId: ngo.userId.toString(),
        type: 'NGO_PRIORITY_REPORT',
        title: 'Priority issue available',
        body: `${report.referenceCode} is available on your dashboard. Review it and choose whether to take it up.`,
        data: { reportId: report.id },
      })
    )
  );
}

async function ensurePriorityParticipation(ngoId: Types.ObjectId, reportId: string) {
  const existing = await NGOParticipation.findOne({ ngoId, reportId });
  if (existing) {
    if (existing.status === NGOParticipationStatus.DECLINED) {
      throw new ApiError(403, 'This report was declined by your organization');
    }
    return existing;
  }
  const report = await Report.findById(reportId);
  if (!report) throw new ApiError(404, 'Report not found');
  if (report.priority !== ReportPriority.HIGH || !OPEN_REPORT_STATUSES.includes(report.status as ReportStatus)) {
    throw new ApiError(403, 'This report is not available for organization review');
  }
  return NGOParticipation.create({
    reportId: report._id,
    ngoId,
    status: NGOParticipationStatus.SHARED,
  });
}

export async function reviewNgo(id: string, adminId: string, input: { status: NGOVerificationStatus; notes?: string }) {
  const ngo = await NGO.findById(id);
  if (!ngo) throw new ApiError(404, 'NGO not found');
  ngo.verificationStatus = input.status;
  ngo.verificationNotes = input.notes;
  if (input.status === NGOVerificationStatus.VERIFIED) {
    ngo.verifiedAt = new Date();
    ngo.verifiedBy = new Types.ObjectId(adminId);
  }
  if (input.status === NGOVerificationStatus.SUSPENDED) {
    await User.findByIdAndUpdate(ngo.userId, { isActive: false });
  }
  if (input.status === NGOVerificationStatus.VERIFIED) {
    await User.findByIdAndUpdate(ngo.userId, { isActive: true });
  }
  await ngo.save();
  await createNotification({
    userId: ngo.userId.toString(),
    type: 'NGO_VERIFICATION',
    title: `Organization ${input.status.toLowerCase()}`,
    body: input.notes || `Your organization status is now ${input.status}.`,
  });
  return ngo;
}

export async function shareReportWithNgos(adminId: string, reportId: string, input: { ngoIds: string[]; instructions?: string }) {
  const report = await Report.findById(reportId);
  if (!report) throw new ApiError(404, 'Report not found');

  const ngos = await NGO.find({
    _id: { $in: input.ngoIds },
    verificationStatus: NGOVerificationStatus.VERIFIED,
  });
  if (!ngos.length) throw new ApiError(400, 'Select at least one verified NGO');

  const created = [];
  for (const ngo of ngos) {
    const participation = await NGOParticipation.findOneAndUpdate(
      { reportId: report._id, ngoId: ngo._id },
      {
        reportId: report._id,
        ngoId: ngo._id,
        status: NGOParticipationStatus.SHARED,
        adminInstructions: input.instructions,
        sharedBy: adminId,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    created.push(participation);
    await createNotification({
      userId: ngo.userId.toString(),
      type: 'NGO_REPORT_SHARED',
      title: 'A report was shared with your organization',
      body: `${report.referenceCode} is available for review. Complaint status remains ${report.status}.`,
      data: { reportId: report.id, participationId: participation.id },
    });
  }
  return created;
}

export async function reviewActivity(activityId: string, adminId: string, input: { status: NGOActivityStatus; feedback?: string }) {
  const activity = await NGOActivity.findById(activityId);
  if (!activity) throw new ApiError(404, 'Activity not found');
  activity.status = input.status;
  activity.adminFeedback = input.feedback;
  await activity.save();
  const ngo = await NGO.findById(activity.ngoId);
  if (ngo) {
    await createNotification({
      userId: ngo.userId.toString(),
      type: 'NGO_ACTIVITY_REVIEW',
      title: 'Activity review updated',
      body: input.feedback || `Your activity was marked ${input.status}.`,
    });
  }
  return activity;
}

export async function reviewDonation(ngoId: string, adminId: string, input: { status: DonationReviewStatus; notes?: string }) {
  const donation = await NGODonationDetails.findOne({ ngoId });
  if (!donation) throw new ApiError(404, 'Donation details not found');
  donation.reviewStatus = input.status;
  donation.reviewNotes = input.notes;
  donation.reviewedBy = new Types.ObjectId(adminId);
  donation.reviewedAt = new Date();
  await donation.save();
  return donation;
}

export async function getNgoDashboard(userId: string) {
  const ngo = await requireNgoForUser(userId);
  const handled = await NGOParticipation.find({
    ngoId: ngo._id,
    status: {
      $in: [
        NGOParticipationStatus.ACCEPTED,
        NGOParticipationStatus.IN_PROGRESS,
        NGOParticipationStatus.COMPLETED,
        NGOParticipationStatus.DECLINED,
      ],
    },
  }).select('reportId');
  const [shared, available, accepted, declined, active, completed, pendingReview, totalProjects, activeProjects, pendingSponsorships, confirmedSupport, recentReports] = await Promise.all([
    NGOParticipation.countDocuments({ ngoId: ngo._id }),
    Report.countDocuments({
      priority: ReportPriority.HIGH,
      status: { $in: OPEN_REPORT_STATUSES },
      _id: { $nin: handled.map((item) => item.reportId) },
    }),
    NGOParticipation.countDocuments({ ngoId: ngo._id, status: { $in: [NGOParticipationStatus.ACCEPTED, NGOParticipationStatus.IN_PROGRESS] } }),
    NGOParticipation.countDocuments({ ngoId: ngo._id, status: NGOParticipationStatus.DECLINED }),
    NGOActivity.countDocuments({ ngoId: ngo._id, status: { $in: [NGOActivityStatus.IN_PROGRESS, NGOActivityStatus.SUBMITTED, NGOActivityStatus.CORRECTION_REQUESTED] } }),
    NGOActivity.countDocuments({ ngoId: ngo._id, status: NGOActivityStatus.VERIFIED }),
    NGOActivity.countDocuments({ ngoId: ngo._id, status: NGOActivityStatus.SUBMITTED }),
    NGOProject.countDocuments({ ngoId: ngo._id }),
    NGOProject.countDocuments({ ngoId: ngo._id, status: { $in: [ProjectStatus.PUBLISHED, ProjectStatus.IN_PROGRESS] } }),
    Sponsorship.countDocuments({ ngoId: ngo._id, status: SponsorshipStatus.PROPOSED }),
    Sponsorship.countDocuments({ ngoId: ngo._id, status: SponsorshipStatus.RECEIVED_VERIFIED }),
    Report.find({
      priority: ReportPriority.HIGH,
      status: { $in: OPEN_REPORT_STATUSES },
      _id: { $nin: handled.map((item) => item.reportId) },
    })
      .sort({ createdAt: -1 })
      .limit(6)
      .select('referenceCode title category landmark priority status'),
  ]);
  return {
    ngo,
    metrics: { shared, available, accepted, declined, active, completed, pendingReview, totalProjects, activeProjects, pendingSponsorships, confirmedSupport },
    recent: recentReports,
  };
}

export async function listNgoReports(userId: string, mode: 'available' | 'assigned') {
  const ngo = await requireNgoForUser(userId);
  if (mode === 'assigned') {
    const items = await NGOParticipation.find({
      ngoId: ngo._id,
      status: { $in: [NGOParticipationStatus.ACCEPTED, NGOParticipationStatus.IN_PROGRESS, NGOParticipationStatus.COMPLETED] },
    })
      .sort({ updatedAt: -1 })
      .populate('reportId');
    return items.map((item) => ({
      participation: item,
      report: item.reportId && typeof item.reportId === 'object' && 'referenceCode' in item.reportId
        ? serializeNgoReport(item.reportId as never)
        : null,
    }));
  }

  const handled = await NGOParticipation.find({
    ngoId: ngo._id,
    status: {
      $in: [
        NGOParticipationStatus.ACCEPTED,
        NGOParticipationStatus.IN_PROGRESS,
        NGOParticipationStatus.COMPLETED,
        NGOParticipationStatus.DECLINED,
      ],
    },
  }).select('reportId');
  const reports = await Report.find({
    priority: ReportPriority.HIGH,
    status: { $in: OPEN_REPORT_STATUSES },
    _id: { $nin: handled.map((item) => item.reportId) },
  }).sort({ createdAt: -1 });
  const participations = await NGOParticipation.find({
    ngoId: ngo._id,
    reportId: { $in: reports.map((item) => item._id) },
  });

  return reports.map((report) => ({
    participation: participations.find((item) => item.reportId.toString() === report.id) ?? {
      status: NGOParticipationStatus.SHARED,
      reportId: report._id,
    },
    report: serializeNgoReport(report),
  }));
}

export async function getNgoReport(userId: string, reportId: string) {
  const ngo = await requireNgoForUser(userId);
  const participation = await ensurePriorityParticipation(ngo._id as Types.ObjectId, reportId);
  if (participation.status === NGOParticipationStatus.SHARED) {
    participation.status = NGOParticipationStatus.VIEWED;
    participation.viewedAt = new Date();
    await participation.save();
  }
  const report = await Report.findById(reportId);
  if (!report) throw new ApiError(404, 'Report not found');
  return {
    participation,
    report: serializeNgoReport(report),
    complaintStatus: report.status,
  };
}

export async function respondToReport(userId: string, reportId: string, input: { action: 'ACCEPT' | 'DECLINE'; note?: string }) {
  const ngo = await requireNgoForUser(userId);
  if (ngo.verificationStatus !== NGOVerificationStatus.VERIFIED) {
    throw new ApiError(403, 'Only verified NGOs can accept or decline reports');
  }
  const participation = await ensurePriorityParticipation(ngo._id as Types.ObjectId, reportId);
  if (!([NGOParticipationStatus.SHARED, NGOParticipationStatus.VIEWED] as NGOParticipationStatus[]).includes(participation.status)) {
    throw new ApiError(400, 'This report has already been answered');
  }
  participation.status = input.action === 'ACCEPT' ? NGOParticipationStatus.ACCEPTED : NGOParticipationStatus.DECLINED;
  participation.responseNote = input.note;
  participation.respondedAt = new Date();
  await participation.save();
  return participation;
}

export async function updateParticipation(userId: string, reportId: string, input: { status: NGOParticipationStatus; note?: string }) {
  const ngo = await requireNgoForUser(userId);
  const participation = await NGOParticipation.findOne({ ngoId: ngo._id, reportId });
  if (!participation) throw new ApiError(403, 'This report has not been shared with your organization');
  const allowed: NGOParticipationStatus[] = [
    NGOParticipationStatus.IN_PROGRESS,
    NGOParticipationStatus.COMPLETED,
    NGOParticipationStatus.CANCELLED,
  ];
  if (!allowed.includes(input.status)) {
    throw new ApiError(400, 'Unsupported participation update');
  }
  if (!([NGOParticipationStatus.ACCEPTED, NGOParticipationStatus.IN_PROGRESS] as NGOParticipationStatus[]).includes(participation.status) && input.status !== NGOParticipationStatus.CANCELLED) {
    throw new ApiError(400, 'Accept the report before updating progress');
  }
  participation.status = input.status;
  if (input.note) participation.responseNote = input.note;
  await participation.save();
  return participation;
}

export async function updateOrganization(userId: string, input: Record<string, unknown>, logo?: Express.Multer.File) {
  const ngo = await requireNgoForUser(userId);
  const fields = ['name', 'description', 'mission', 'phone', 'website', 'address', 'serviceAreas', 'supportedCategories', 'socialLinks', 'showPublicLocation', 'publicLatitude', 'publicLongitude'] as const;
  for (const field of fields) {
    if (input[field] !== undefined) {
      (ngo as unknown as Record<string, unknown>)[field] = input[field];
    }
  }
  if (logo) {
    const uploaded = await uploadImageBuffer(logo.buffer, 'ngo-logos');
    ngo.logoUrl = uploaded.url;
    ngo.logoPublicId = uploaded.publicId;
  }
  await ngo.save();
  return ngo;
}

export async function upsertDonation(userId: string, input: {
  bankName: string;
  accountTitle: string;
  accountNumber: string;
  iban?: string;
  instructions?: string;
  paymentLinks?: string[];
}) {
  const ngo = await requireNgoForUser(userId);
  if (ngo.verificationStatus !== NGOVerificationStatus.VERIFIED) {
    throw new ApiError(403, 'Only verified NGOs can submit donation details');
  }
  return NGODonationDetails.findOneAndUpdate(
    { ngoId: ngo._id },
    {
      ...input,
      ngoId: ngo._id,
      reviewStatus: DonationReviewStatus.PENDING_REVIEW,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

export async function getOwnDonation(userId: string) {
  const ngo = await requireNgoForUser(userId);
  return NGODonationDetails.findOne({ ngoId: ngo._id });
}

export async function listActivities(userId: string) {
  const ngo = await requireNgoForUser(userId);
  return NGOActivity.find({ ngoId: ngo._id }).sort({ updatedAt: -1 });
}

export async function createActivity(userId: string, input: { reportId: string; title: string; description: string }) {
  const ngo = await requireNgoForUser(userId);
  const participation = await NGOParticipation.findOne({ ngoId: ngo._id, reportId: input.reportId });
  if (!participation || !([NGOParticipationStatus.ACCEPTED, NGOParticipationStatus.IN_PROGRESS] as NGOParticipationStatus[]).includes(participation.status)) {
    throw new ApiError(400, 'Accept the shared report before creating an activity');
  }
  participation.status = NGOParticipationStatus.IN_PROGRESS;
  await participation.save();
  return NGOActivity.create({
    ngoId: ngo._id,
    reportId: input.reportId,
    title: input.title,
    description: input.description,
  });
}

export async function updateActivity(userId: string, activityId: string, input: { progress?: number; note?: string; submit?: boolean }, image?: Express.Multer.File) {
  const ngo = await requireNgoForUser(userId);
  const activity = await NGOActivity.findOne({ _id: activityId, ngoId: ngo._id });
  if (!activity) throw new ApiError(404, 'Activity not found');
  if (input.progress !== undefined) activity.progress = input.progress;
  if (input.note) activity.notes.push(input.note);
  if (image) {
    const uploaded = await uploadImageBuffer(image.buffer, 'ngo-activities');
    activity.imageUrls.push(uploaded.url);
    activity.imagePublicIds.push(uploaded.publicId);
  }
  if (input.submit) {
    activity.status = NGOActivityStatus.SUBMITTED;
    activity.completedAt = new Date();
    activity.progress = 100;
  }
  await activity.save();
  return activity;
}

export async function listPublicNgos(query: { search?: string; category?: ReportCategory; area?: string }) {
  const filter: Record<string, unknown> = {
    $or: [{ verificationStatus: NGOVerificationStatus.VERIFIED }, { directoryListing: true }],
  };
  if (query.category) filter.supportedCategories = query.category;
  if (query.area) filter.serviceAreas = new RegExp(query.area.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (query.search) {
    const safe = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [{ name: new RegExp(safe, 'i') }, { description: new RegExp(safe, 'i') }];
  }
  const ngos = await NGO.find(filter).sort({ name: 1 });
  const ids = ngos.map((item) => item._id);
  const [activities, donations] = await Promise.all([
    NGOActivity.find({ ngoId: { $in: ids } }),
    NGODonationDetails.find({ ngoId: { $in: ids }, reviewStatus: DonationReviewStatus.APPROVED }),
  ]);
  return ngos.map((ngo) => {
    const related = activities.filter((item) => item.ngoId.toString() === ngo.id);
    const donation = donations.find((item) => item.ngoId.toString() === ngo.id);
    const verified = ngo.verificationStatus === NGOVerificationStatus.VERIFIED;
    return {
      id: ngo.id,
      slug: ngo.slug,
      name: ngo.name,
      logoUrl: ngo.logoUrl ?? null,
      description: ngo.description ?? null,
      serviceAreas: ngo.serviceAreas,
      supportedCategories: ngo.supportedCategories,
      completedActivities: related.filter((item) => item.status === NGOActivityStatus.VERIFIED).length,
      ongoingActivities: related.filter((item) => item.status !== NGOActivityStatus.VERIFIED).length,
      verificationStatus: ngo.verificationStatus,
      isDemo: ngo.isDemo,
      directoryListing: ngo.directoryListing,
      initials: ngo.initials ?? ngo.name.slice(0, 2).toUpperCase(),
      hasDonationDetails: verified && Boolean(donation),
      donation:
        verified && donation
          ? {
              bankName: donation.bankName,
              accountTitle: donation.accountTitle,
              accountNumber: donation.accountNumber,
              iban: donation.iban ?? null,
              instructions: donation.instructions ?? null,
            }
          : null,
      publicLatitude: ngo.showPublicLocation ? ngo.publicLatitude ?? null : null,
      publicLongitude: ngo.showPublicLocation ? ngo.publicLongitude ?? null : null,
    };
  });
}

export async function getPublicNgo(slug: string) {
  const ngo = await NGO.findOne({
    slug,
    $or: [{ verificationStatus: NGOVerificationStatus.VERIFIED }, { directoryListing: true }],
  });
  if (!ngo) throw new ApiError(404, 'NGO not found');
  const [activities, donation] = await Promise.all([
    NGOActivity.find({ ngoId: ngo._id, status: { $in: [NGOActivityStatus.VERIFIED, NGOActivityStatus.SUBMITTED, NGOActivityStatus.IN_PROGRESS] } }).sort({ updatedAt: -1 }),
    NGODonationDetails.findOne({ ngoId: ngo._id, reviewStatus: DonationReviewStatus.APPROVED }),
  ]);
  return {
    id: ngo.id,
    slug: ngo.slug,
    name: ngo.name,
    logoUrl: ngo.logoUrl ?? null,
    coverUrl: ngo.coverUrl ?? null,
    description: ngo.description ?? null,
    mission: ngo.mission ?? null,
    website: ngo.website ?? null,
    serviceAreas: ngo.serviceAreas,
    supportedCategories: ngo.supportedCategories,
    verificationStatus: ngo.verificationStatus,
    verifiedAt: ngo.verifiedAt ?? null,
    isDemo: ngo.isDemo,
    directoryListing: ngo.directoryListing,
    initials: ngo.initials ?? ngo.name.slice(0, 2).toUpperCase(),
    activities: activities.map((item) => ({
      id: item.id,
      title: item.title,
      description: item.description,
      status: item.status,
      progress: item.progress,
      completedAt: item.completedAt ?? null,
    })),
    donation: donation && ngo.verificationStatus === NGOVerificationStatus.VERIFIED
      ? {
          bankName: donation.bankName,
          accountTitle: donation.accountTitle,
          accountNumber: donation.accountNumber,
          iban: donation.iban ?? null,
          instructions: donation.instructions ?? null,
          paymentLinks: donation.paymentLinks,
          notice:
            'Donations go directly to the NGO published account. WaterWatch AI does not process payments. Verify organization details before transferring funds.',
        }
      : null,
  };
}

export async function getOwnOrganization(userId: string) {
  return requireNgoForUser(userId);
}
