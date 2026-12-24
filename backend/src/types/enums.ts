export const UserRole = {
  CITIZEN: 'CITIZEN',
  ADMIN: 'ADMIN',
  FIELD_WORKER: 'FIELD_WORKER',
  NGO: 'NGO',
  BUSINESS: 'BUSINESS',
  TANKER_PROVIDER: 'TANKER_PROVIDER',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const ReportCategory = {
  WATER_LEAKAGE: 'WATER_LEAKAGE',
  WATER_SHORTAGE: 'WATER_SHORTAGE',
  BLOCKED_DRAIN: 'BLOCKED_DRAIN',
  WATERLOGGING: 'WATERLOGGING',
  OTHER: 'OTHER',
} as const;

export type ReportCategory = (typeof ReportCategory)[keyof typeof ReportCategory];

export const ReportStatus = {
  SUBMITTED: 'SUBMITTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  REJECTED: 'REJECTED',
  DUPLICATE: 'DUPLICATE',
} as const;

export type ReportStatus = (typeof ReportStatus)[keyof typeof ReportStatus];

export const ReportPriority = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
} as const;

export type ReportPriority = (typeof ReportPriority)[keyof typeof ReportPriority];

export const AnalysisStatus = {
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
  SKIPPED: 'SKIPPED',
} as const;

export type AnalysisStatus = (typeof AnalysisStatus)[keyof typeof AnalysisStatus];

export const AssignmentStatus = {
  ASSIGNED: 'ASSIGNED',
  ACCEPTED: 'ACCEPTED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;

export type AssignmentStatus = (typeof AssignmentStatus)[keyof typeof AssignmentStatus];

export const InvitationStatus = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  EXPIRED: 'EXPIRED',
  REVOKED: 'REVOKED',
} as const;
export type InvitationStatus = (typeof InvitationStatus)[keyof typeof InvitationStatus];

export const NGOVerificationStatus = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
} as const;
export type NGOVerificationStatus = (typeof NGOVerificationStatus)[keyof typeof NGOVerificationStatus];

export const NGOParticipationStatus = {
  SHARED: 'SHARED',
  VIEWED: 'VIEWED',
  ACCEPTED: 'ACCEPTED',
  DECLINED: 'DECLINED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type NGOParticipationStatus = (typeof NGOParticipationStatus)[keyof typeof NGOParticipationStatus];

export const NGOActivityStatus = {
  DRAFT: 'DRAFT',
  IN_PROGRESS: 'IN_PROGRESS',
  SUBMITTED: 'SUBMITTED',
  VERIFIED: 'VERIFIED',
  CORRECTION_REQUESTED: 'CORRECTION_REQUESTED',
} as const;
export type NGOActivityStatus = (typeof NGOActivityStatus)[keyof typeof NGOActivityStatus];

export const DonationReviewStatus = {
  DRAFT: 'DRAFT',
  PENDING_REVIEW: 'PENDING_REVIEW',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;
export type DonationReviewStatus = (typeof DonationReviewStatus)[keyof typeof DonationReviewStatus];

export const ProjectStatus = {
  DRAFT: 'DRAFT',
  PENDING_APPROVAL: 'PENDING_APPROVAL',
  PUBLISHED: 'PUBLISHED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
} as const;
export type ProjectStatus = (typeof ProjectStatus)[keyof typeof ProjectStatus];

export const SponsorshipStatus = {
  PROPOSED: 'PROPOSED',
  ACCEPTED: 'ACCEPTED',
  DECLINED: 'DECLINED',
  COMMITTED: 'COMMITTED',
  RECEIVED_PENDING_VERIFICATION: 'RECEIVED_PENDING_VERIFICATION',
  RECEIVED_VERIFIED: 'RECEIVED_VERIFIED',
  CANCELLED: 'CANCELLED',
} as const;
export type SponsorshipStatus = (typeof SponsorshipStatus)[keyof typeof SponsorshipStatus];

export const TankerProviderStatus = {
  PENDING: 'PENDING',
  VERIFIED: 'VERIFIED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
} as const;
export type TankerProviderStatus = (typeof TankerProviderStatus)[keyof typeof TankerProviderStatus];

export const TankerVehicleStatus = {
  AVAILABLE: 'AVAILABLE',
  BUSY: 'BUSY',
  OFFLINE: 'OFFLINE',
} as const;
export type TankerVehicleStatus = (typeof TankerVehicleStatus)[keyof typeof TankerVehicleStatus];

export const TankerBookingStatus = {
  REQUESTED: 'REQUESTED',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  IN_PROGRESS: 'IN_PROGRESS',
  DELIVERED: 'DELIVERED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
} as const;
export type TankerBookingStatus = (typeof TankerBookingStatus)[keyof typeof TankerBookingStatus];

export const TERMINAL_STATUSES: ReportStatus[] = [
  ReportStatus.RESOLVED,
  ReportStatus.REJECTED,
  ReportStatus.DUPLICATE,
];

export const STATUS_TRANSITIONS: Record<ReportStatus, ReportStatus[]> = {
  SUBMITTED: [ReportStatus.UNDER_REVIEW, ReportStatus.REJECTED, ReportStatus.DUPLICATE],
  UNDER_REVIEW: [ReportStatus.ASSIGNED, ReportStatus.REJECTED, ReportStatus.DUPLICATE],
  ASSIGNED: [ReportStatus.IN_PROGRESS, ReportStatus.REJECTED, ReportStatus.DUPLICATE, ReportStatus.UNDER_REVIEW],
  IN_PROGRESS: [ReportStatus.RESOLVED, ReportStatus.REJECTED],
  RESOLVED: [],
  REJECTED: [],
  DUPLICATE: [],
};

export const CATEGORY_LABELS: Record<ReportCategory, string> = {
  WATER_LEAKAGE: 'Water Leakage',
  WATER_SHORTAGE: 'Water Shortage',
  BLOCKED_DRAIN: 'Blocked Drain',
  WATERLOGGING: 'Waterlogging/Flooding',
  OTHER: 'Other',
};
