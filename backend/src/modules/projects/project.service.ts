import { Types } from 'mongoose';
import { Business } from '../../models/Business';
import { NGO } from '../../models/NGO';
import { NGOProject } from '../../models/NGOProject';
import { Sponsorship } from '../../models/Sponsorship';
import { SponsorshipEvidence } from '../../models/SponsorshipEvidence';
import {
  DonationReviewStatus,
  NGOVerificationStatus,
  ProjectStatus,
  ReportCategory,
  SponsorshipStatus,
} from '../../types/enums';
import { ApiError } from '../../utils/ApiError';
import { paginationMeta } from '../../utils/apiResponse';
import { slugify } from '../../utils/slug';
import { uploadImageBuffer } from '../../services/cloudinary.service';
import { writeAudit } from '../audit/audit.service';
import { createNotification } from '../notifications/notification.service';

const PUBLIC_PROJECT_STATUSES = [ProjectStatus.PUBLISHED, ProjectStatus.IN_PROGRESS, ProjectStatus.COMPLETED];

async function requireNgo(userId: string) {
  const ngo = await NGO.findOne({ userId });
  if (!ngo) throw new ApiError(404, 'NGO profile not found');
  return ngo;
}

async function requireBusiness(userId: string) {
  const business = await Business.findOne({ userId });
  if (!business) throw new ApiError(404, 'Business profile not found');
  return business;
}

async function fundingForProject(projectId: Types.ObjectId | string) {
  const rows = await Sponsorship.find({ projectId });
  const proposed = rows
    .filter((item) => item.status === SponsorshipStatus.PROPOSED)
    .reduce((sum, item) => sum + item.amountProposed, 0);
  const committedStatuses: SponsorshipStatus[] = [
    SponsorshipStatus.ACCEPTED,
    SponsorshipStatus.COMMITTED,
    SponsorshipStatus.RECEIVED_PENDING_VERIFICATION,
    SponsorshipStatus.RECEIVED_VERIFIED,
  ];
  const committed = rows
    .filter((item) => committedStatuses.includes(item.status))
    .reduce((sum, item) => sum + (item.amountCommitted || item.amountProposed), 0);
  const receivedVerified = rows
    .filter((item) => item.status === SponsorshipStatus.RECEIVED_VERIFIED)
    .reduce((sum, item) => sum + item.amountReceived, 0);
  return { proposed, committed, receivedVerified, raised: receivedVerified };
}

function serializeProject(project: InstanceType<typeof NGOProject>, extras: Record<string, unknown> = {}) {
  return {
    id: project.id,
    title: project.title,
    slug: project.slug,
    description: project.description,
    problem: project.problem,
    solution: project.solution,
    category: project.category,
    locationName: project.locationName,
    latitude: project.latitude,
    longitude: project.longitude,
    serviceArea: project.serviceArea,
    imageUrls: project.imageUrls,
    budgetPkr: project.budgetPkr,
    durationDays: project.durationDays,
    expectedImpact: project.expectedImpact,
    timeline: project.timeline,
    progress: project.progress,
    status: project.status,
    updates: project.updates,
    isDemo: project.isDemo,
    publishedAt: project.publishedAt ?? null,
    createdAt: project.createdAt,
    ...extras,
  };
}

export async function listPublicProjects(query: {
  search?: string;
  category?: ReportCategory;
  area?: string;
  status?: ProjectStatus;
  ngo?: string;
  page: number;
  limit: number;
}) {
  const filter: Record<string, unknown> = { status: { $in: PUBLIC_PROJECT_STATUSES } };
  if (query.category) filter.category = query.category;
  if (query.status && (PUBLIC_PROJECT_STATUSES as readonly string[]).includes(query.status)) filter.status = query.status;
  if (query.area) filter.serviceArea = new RegExp(query.area.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (query.search) {
    const safe = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [{ title: new RegExp(safe, 'i') }, { description: new RegExp(safe, 'i') }, { locationName: new RegExp(safe, 'i') }];
  }
  if (query.ngo) {
    const ngo = await NGO.findOne({ slug: query.ngo });
    if (ngo) filter.ngoId = ngo._id;
  }

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    NGOProject.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    NGOProject.countDocuments(filter),
  ]);
  const ngoIds = items.map((item) => item.ngoId);
  const ngos = await NGO.find({ _id: { $in: ngoIds } });

  const data = await Promise.all(
    items.map(async (project) => {
      const ngo = ngos.find((item) => item.id === project.ngoId.toString());
      const funding = await fundingForProject(project._id);
      return serializeProject(project, {
        remainingBudget: Math.max(0, project.budgetPkr - funding.receivedVerified),
        fundedPercent: project.budgetPkr > 0 ? Math.min(100, Math.round((funding.receivedVerified / project.budgetPkr) * 100)) : 0,
        funding,
        ngo: ngo
          ? {
              name: ngo.name,
              slug: ngo.slug,
              logoUrl: ngo.logoUrl ?? null,
              initials: ngo.initials ?? ngo.name.slice(0, 2).toUpperCase(),
              verificationStatus: ngo.verificationStatus,
              isDemo: ngo.isDemo,
              directoryListing: ngo.directoryListing,
            }
          : null,
      });
    })
  );

  return { items: data, meta: paginationMeta(query.page, query.limit, total) };
}

export async function getPublicProject(id: string) {
  const project = Types.ObjectId.isValid(id)
    ? await NGOProject.findById(id)
    : await NGOProject.findOne({ slug: id });
  if (!project || !(PUBLIC_PROJECT_STATUSES as readonly string[]).includes(project.status)) {
    throw new ApiError(404, 'Project not found');
  }
  const ngo = await NGO.findById(project.ngoId);
  const funding = await fundingForProject(project._id);
  const sponsors = await Sponsorship.find({
    projectId: project._id,
    status: SponsorshipStatus.RECEIVED_VERIFIED,
    recognitionApproved: true,
  });
  const businesses = await Business.find({ _id: { $in: sponsors.map((item) => item.businessId) }, publicRecognition: true });
  return serializeProject(project, {
    remainingBudget: Math.max(0, project.budgetPkr - funding.receivedVerified),
    fundedPercent: project.budgetPkr > 0 ? Math.min(100, Math.round((funding.receivedVerified / project.budgetPkr) * 100)) : 0,
    funding,
    ngo: ngo
      ? {
          name: ngo.name,
          slug: ngo.slug,
          logoUrl: ngo.logoUrl ?? null,
          initials: ngo.initials ?? ngo.name.slice(0, 2).toUpperCase(),
          description: ngo.description ?? null,
          verificationStatus: ngo.verificationStatus,
          isDemo: ngo.isDemo,
        }
      : null,
    sponsors: businesses.map((item) => ({
      name: item.name,
      slug: item.slug,
      logoUrl: item.logoUrl ?? null,
      isDemo: item.isDemo,
    })),
  });
}

export async function listNgoProjects(userId: string) {
  const ngo = await requireNgo(userId);
  const items = await NGOProject.find({ ngoId: ngo._id }).sort({ updatedAt: -1 });
  return Promise.all(
    items.map(async (project) => {
      const funding = await fundingForProject(project._id);
      return serializeProject(project, {
        remainingBudget: Math.max(0, project.budgetPkr - funding.receivedVerified),
        fundedPercent: project.budgetPkr > 0 ? Math.min(100, Math.round((funding.receivedVerified / project.budgetPkr) * 100)) : 0,
        funding,
      });
    })
  );
}

export async function createNgoProject(
  userId: string,
  input: {
    title: string;
    description: string;
    problem: string;
    solution: string;
    category: ReportCategory;
    locationName: string;
    latitude: number;
    longitude: number;
    serviceArea: string;
    budgetPkr: number;
    durationDays: number;
    expectedImpact: string;
    timeline: string;
  },
  image?: Express.Multer.File
) {
  const ngo = await requireNgo(userId);
  const imageUrls: string[] = [];
  if (image) {
    const uploaded = await uploadImageBuffer(image.buffer, 'ngo-projects');
    imageUrls.push(uploaded.url);
  }
  const project = await NGOProject.create({
    ...input,
    ngoId: ngo._id,
    slug: `${slugify(input.title)}-${Date.now().toString(36)}`,
    imageUrls,
    status: ProjectStatus.DRAFT,
  });
  return serializeProject(project);
}

export async function updateNgoProject(userId: string, id: string, input: Record<string, unknown>, image?: Express.Multer.File) {
  const ngo = await requireNgo(userId);
  const project = await NGOProject.findOne({ _id: id, ngoId: ngo._id });
  if (!project) throw new ApiError(404, 'Project not found');
  if (project.status === ProjectStatus.COMPLETED) throw new ApiError(400, 'Completed projects cannot be edited');
  Object.assign(project, input);
  if (image) {
    const uploaded = await uploadImageBuffer(image.buffer, 'ngo-projects');
    project.imageUrls.push(uploaded.url);
  }
  if (project.status === ProjectStatus.PUBLISHED) {
    project.status = ProjectStatus.PENDING_APPROVAL;
  }
  await project.save();
  return serializeProject(project);
}

export async function submitNgoProject(userId: string, id: string) {
  const ngo = await requireNgo(userId);
  const project = await NGOProject.findOne({ _id: id, ngoId: ngo._id });
  if (!project) throw new ApiError(404, 'Project not found');
  project.status = ProjectStatus.PENDING_APPROVAL;
  await project.save();
  return serializeProject(project);
}

export async function listAdminProjects(query: { status?: ProjectStatus; page: number; limit: number }) {
  const filter = query.status ? { status: query.status } : {};
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    NGOProject.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(query.limit).populate('ngoId', 'name slug verificationStatus isDemo'),
    NGOProject.countDocuments(filter),
  ]);
  return { items, meta: paginationMeta(query.page, query.limit, total) };
}

export async function reviewProject(adminId: string, id: string, input: { status: ProjectStatus; notes?: string }) {
  const project = await NGOProject.findById(id);
  if (!project) throw new ApiError(404, 'Project not found');
  const before = { status: project.status };
  project.status = input.status;
  project.reviewNotes = input.notes;
  project.reviewedBy = new Types.ObjectId(adminId);
  if (input.status === ProjectStatus.PUBLISHED || input.status === ProjectStatus.IN_PROGRESS) {
    project.publishedAt = project.publishedAt ?? new Date();
  }
  await project.save();
  await writeAudit({
    actorId: adminId,
    action: 'PROJECT_REVIEW',
    entityType: 'NGOProject',
    entityId: project.id,
    before,
    after: { status: project.status },
  });
  return project;
}

export async function createSponsorship(userId: string, input: { projectId: string; amountProposed: number; message: string }) {
  const business = await requireBusiness(userId);
  const project = await NGOProject.findById(input.projectId);
  if (!project || !(PUBLIC_PROJECT_STATUSES as readonly string[]).includes(project.status)) throw new ApiError(404, 'Project not found');
  const funding = await fundingForProject(project._id);
  const remaining = Math.max(0, project.budgetPkr - funding.receivedVerified);
  if (remaining <= 0) throw new ApiError(400, 'This project is already fully funded');
  const amount = Math.min(input.amountProposed, remaining);
  const sponsorship = await Sponsorship.create({
    projectId: project._id,
    ngoId: project.ngoId,
    businessId: business._id,
    amountProposed: amount,
    amountCommitted: amount,
    amountReceived: amount,
    message: input.message,
    status: SponsorshipStatus.RECEIVED_VERIFIED,
    recognitionApproved: true,
  });
  const updatedFunding = await fundingForProject(project._id);
  const remainingAfter = Math.max(0, project.budgetPkr - updatedFunding.receivedVerified);
  const fundedPercent = project.budgetPkr > 0 ? Math.min(100, Math.round((updatedFunding.receivedVerified / project.budgetPkr) * 100)) : 0;
  const ngo = await NGO.findById(project.ngoId);
  if (ngo) {
    await createNotification({
      userId: ngo.userId.toString(),
      type: 'SPONSORSHIP',
      title: remainingAfter === 0 ? 'Project fully funded' : 'New sponsorship received',
      body:
        remainingAfter === 0
          ? `${business.name} sponsored ${amount.toLocaleString()} PKR and ${project.title} is now fully funded.`
          : `${business.name} sponsored ${amount.toLocaleString()} PKR for ${project.title}. Remaining budget is ${remainingAfter.toLocaleString()} PKR.`,
      data: { sponsorshipId: sponsorship.id, projectId: project.id },
    });
  }
  await writeAudit({
    actorId: userId,
    action: 'SPONSORSHIP_FUNDED',
    entityType: 'Sponsorship',
    entityId: sponsorship.id,
    after: { amountReceived: sponsorship.amountReceived, status: sponsorship.status, fundedPercent },
  });
  return {
    sponsorship,
    funding: updatedFunding,
    remainingBudget: remainingAfter,
    fundedPercent,
  };
}

async function populateSponsorship(id: string) {
  return Sponsorship.findById(id)
    .populate('projectId', 'title slug budgetPkr isDemo status')
    .populate('ngoId', 'name slug logoUrl isDemo verificationStatus')
    .populate('businessId', 'name slug logoUrl isDemo');
}

export async function listBusinessSponsorships(userId: string) {
  const business = await requireBusiness(userId);
  return Sponsorship.find({ businessId: business._id })
    .sort({ updatedAt: -1 })
    .populate('projectId', 'title slug budgetPkr isDemo status')
    .populate('ngoId', 'name slug logoUrl isDemo');
}

export async function listNgoSponsorships(userId: string) {
  const ngo = await requireNgo(userId);
  return Sponsorship.find({ ngoId: ngo._id })
    .sort({ updatedAt: -1 })
    .populate('projectId', 'title slug budgetPkr isDemo status')
    .populate('businessId', 'name slug logoUrl isDemo');
}

export async function respondToSponsorship(
  userId: string,
  id: string,
  input: { action: 'ACCEPT' | 'DECLINE' | 'DISCUSS'; response?: string }
) {
  const ngo = await requireNgo(userId);
  const sponsorship = await Sponsorship.findOne({ _id: id, ngoId: ngo._id });
  if (!sponsorship) throw new ApiError(404, 'Sponsorship not found');
  if (sponsorship.status !== SponsorshipStatus.PROPOSED) throw new ApiError(400, 'This offer has already been reviewed');
  const before = { status: sponsorship.status };
  sponsorship.ngoResponse = input.response;
  if (input.action === 'ACCEPT') {
    sponsorship.status = SponsorshipStatus.ACCEPTED;
    sponsorship.amountCommitted = sponsorship.amountProposed;
  } else if (input.action === 'DECLINE') {
    sponsorship.status = SponsorshipStatus.DECLINED;
  } else {
    sponsorship.ngoResponse = input.response || 'The NGO requested a discussion about terms.';
  }
  await sponsorship.save();
  const business = await Business.findById(sponsorship.businessId);
  if (business) {
    await createNotification({
      userId: business.userId.toString(),
      type: 'SPONSORSHIP',
      title: 'Sponsorship update',
      body: `The NGO responded to your offer: ${sponsorship.status}.`,
      data: { sponsorshipId: sponsorship.id },
    });
  }
  await writeAudit({
    actorId: userId,
    action: `SPONSORSHIP_${input.action}`,
    entityType: 'Sponsorship',
    entityId: sponsorship.id,
    before,
    after: { status: sponsorship.status },
  });
  return populateSponsorship(sponsorship.id);
}

export async function confirmSponsorshipReceipt(
  userId: string,
  id: string,
  input: { amountReceived: number; notes?: string },
  image?: Express.Multer.File
) {
  const ngo = await requireNgo(userId);
  const sponsorship = await Sponsorship.findOne({ _id: id, ngoId: ngo._id });
  if (!sponsorship) throw new ApiError(404, 'Sponsorship not found');
  const receiptStatuses: SponsorshipStatus[] = [
    SponsorshipStatus.ACCEPTED,
    SponsorshipStatus.COMMITTED,
    SponsorshipStatus.RECEIVED_PENDING_VERIFICATION,
  ];
  if (!receiptStatuses.includes(sponsorship.status)) {
    throw new ApiError(400, 'Receipt can be confirmed only after the offer is accepted');
  }
  let imageUrl: string | undefined;
  let imagePublicId: string | undefined;
  if (image) {
    const uploaded = await uploadImageBuffer(image.buffer, 'sponsorship-evidence');
    imageUrl = uploaded.url;
    imagePublicId = uploaded.publicId;
  }
  await SponsorshipEvidence.create({
    sponsorshipId: sponsorship._id,
    uploadedBy: userId,
    amount: input.amountReceived,
    notes: input.notes,
    imageUrl,
    imagePublicId,
    reviewStatus: DonationReviewStatus.PENDING_REVIEW,
  });
  const before = { status: sponsorship.status, amountReceived: sponsorship.amountReceived };
  sponsorship.status = SponsorshipStatus.RECEIVED_PENDING_VERIFICATION;
  sponsorship.amountReceived = input.amountReceived;
  sponsorship.amountCommitted = sponsorship.amountCommitted || sponsorship.amountProposed;
  await sponsorship.save();
  await writeAudit({
    actorId: userId,
    action: 'SPONSORSHIP_RECEIPT_SUBMITTED',
    entityType: 'Sponsorship',
    entityId: sponsorship.id,
    before,
    after: { status: sponsorship.status, amountReceived: sponsorship.amountReceived },
  });
  return populateSponsorship(sponsorship.id);
}

export async function listAdminSponsorships(query: { status?: SponsorshipStatus; page: number; limit: number }) {
  const filter = query.status ? { status: query.status } : {};
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Sponsorship.find(filter)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate('projectId', 'title slug isDemo')
      .populate('ngoId', 'name slug')
      .populate('businessId', 'name slug'),
    Sponsorship.countDocuments(filter),
  ]);
  return { items, meta: paginationMeta(query.page, query.limit, total) };
}

export async function reviewSponsorshipEvidence(
  adminId: string,
  sponsorshipId: string,
  input: { status: 'APPROVED' | 'REJECTED'; notes?: string; recognitionApproved?: boolean }
) {
  const sponsorship = await Sponsorship.findById(sponsorshipId);
  if (!sponsorship) throw new ApiError(404, 'Sponsorship not found');
  const evidence = await SponsorshipEvidence.findOne({ sponsorshipId }).sort({ createdAt: -1 });
  if (!evidence) throw new ApiError(404, 'No evidence has been submitted');
  evidence.reviewStatus = input.status === 'APPROVED' ? DonationReviewStatus.APPROVED : DonationReviewStatus.REJECTED;
  evidence.reviewNotes = input.notes;
  evidence.reviewedBy = new Types.ObjectId(adminId);
  evidence.reviewedAt = new Date();
  await evidence.save();
  const before = { status: sponsorship.status };
  if (input.status === 'APPROVED') {
    sponsorship.status = SponsorshipStatus.RECEIVED_VERIFIED;
    sponsorship.amountReceived = evidence.amount;
    sponsorship.recognitionApproved = Boolean(input.recognitionApproved);
  } else {
    sponsorship.status = SponsorshipStatus.COMMITTED;
  }
  await sponsorship.save();
  await writeAudit({
    actorId: adminId,
    action: 'SPONSORSHIP_EVIDENCE_REVIEW',
    entityType: 'Sponsorship',
    entityId: sponsorship.id,
    before,
    after: { status: sponsorship.status, amountReceived: sponsorship.amountReceived },
  });
  return populateSponsorship(sponsorship.id);
}

export async function getBusinessDashboard(userId: string) {
  const business = await requireBusiness(userId);
  const sponsorships = await Sponsorship.find({ businessId: business._id });
  const pending = sponsorships.filter((item) => item.status === SponsorshipStatus.PROPOSED).length;
  const activeStatuses: SponsorshipStatus[] = [
    SponsorshipStatus.ACCEPTED,
    SponsorshipStatus.COMMITTED,
    SponsorshipStatus.RECEIVED_PENDING_VERIFICATION,
  ];
  const active = sponsorships.filter((item) => activeStatuses.includes(item.status)).length;
  const committed = sponsorships.reduce((sum, item) => sum + item.amountCommitted, 0);
  const confirmed = sponsorships
    .filter((item) => item.status === SponsorshipStatus.RECEIVED_VERIFIED)
    .reduce((sum, item) => sum + item.amountReceived, 0);
  const supported = new Set(
    sponsorships.filter((item) => item.status !== SponsorshipStatus.DECLINED && item.status !== SponsorshipStatus.CANCELLED).map((item) => item.projectId.toString())
  );
  return {
    business,
    metrics: {
      totalOffers: sponsorships.length,
      active,
      pending,
      supportedProjects: supported.size,
      committedFunding: committed,
      confirmedFunding: confirmed,
    },
    recent: await Sponsorship.find({ businessId: business._id })
      .sort({ updatedAt: -1 })
      .limit(6)
      .populate('projectId', 'title slug isDemo')
      .populate('ngoId', 'name slug'),
  };
}

export async function updateBusinessProfile(
  userId: string,
  input: Record<string, unknown>,
  logo?: Express.Multer.File
) {
  const business = await requireBusiness(userId);
  Object.assign(business, input);
  if (logo) {
    const uploaded = await uploadImageBuffer(logo.buffer, 'business-logos');
    business.logoUrl = uploaded.url;
    business.logoPublicId = uploaded.publicId;
  }
  await business.save();
  return business;
}

export async function listExploreProjects(userId: string, query: Parameters<typeof listPublicProjects>[0]) {
  await requireBusiness(userId);
  return listPublicProjects(query);
}

export { requireBusiness, requireNgo, fundingForProject };
