import { FilterQuery } from 'mongoose';
import { Report, IReport } from '../../models/Report';
import { User } from '../../models/User';
import { Assignment } from '../../models/Assignment';
import { AIAnalysis } from '../../models/AIAnalysis';
import { recordStatusChange } from '../../services/statusHistory.service';
import { markAnalysisReviewed } from '../ai/ai.service';
import { getReportDetail } from '../reports/report.service';
import { notifyVerifiedNgosOfPriorityReport } from '../ngos/ngo.service';
import {
  AssignmentStatus,
  ReportPriority,
  ReportStatus,
  STATUS_TRANSITIONS,
  TERMINAL_STATUSES,
  UserRole,
} from '../../types/enums';
import { ApiError } from '../../utils/ApiError';
import { paginationMeta } from '../../utils/apiResponse';

export async function listAdminReports(query: {
  status?: ReportStatus;
  category?: string;
  priority?: ReportPriority;
  assignedTo?: string;
  search?: string;
  from?: string;
  to?: string;
  page: number;
  limit: number;
  sort: 'createdAt' | 'priority' | 'status';
  order: 'asc' | 'desc';
}) {
  const filter: FilterQuery<IReport> = {};
  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;
  if (query.priority) filter.priority = query.priority;
  if (query.assignedTo) filter.assignedWorkerId = query.assignedTo;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) filter.createdAt.$lte = new Date(query.to);
  }
  if (query.search) {
    const safe = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { referenceCode: new RegExp(safe, 'i') },
      { description: new RegExp(safe, 'i') },
      { landmark: new RegExp(safe, 'i') },
    ];
  }

  const skip = (query.page - 1) * query.limit;
  const sortDir = query.order === 'asc' ? 1 : -1;
  const [items, total] = await Promise.all([
    Report.find(filter)
      .sort({ [query.sort]: sortDir })
      .skip(skip)
      .limit(query.limit)
      .populate('reporterId', 'name email')
      .populate('assignedWorkerId', 'name email'),
    Report.countDocuments(filter),
  ]);

  return { items, meta: paginationMeta(query.page, query.limit, total) };
}

export async function reviewReport(
  reportId: string,
  adminId: string,
  input: {
    category?: IReport['category'];
    priority?: ReportPriority;
    adminNotes?: string;
    acceptAiSuggestion?: boolean;
    requestInformation?: boolean;
    reason: string;
  }
) {
  const report = await Report.findById(reportId);
  if (!report) throw new ApiError(404, 'Report not found');
  if (TERMINAL_STATUSES.includes(report.status)) {
    throw new ApiError(400, 'Closed reports cannot be reviewed');
  }

  const analysis = await AIAnalysis.findOne({ reportId });

  if (input.acceptAiSuggestion && analysis) {
    if (analysis.suggestedCategory) report.category = analysis.suggestedCategory;
    if (analysis.suggestedPriority) report.priority = analysis.suggestedPriority;
  }

  if (input.category) report.category = input.category;
  if (input.priority) report.priority = input.priority;

  if (analysis) {
    const corrected =
      (input.category && analysis.suggestedCategory && input.category !== analysis.suggestedCategory) ||
      (input.priority && analysis.suggestedPriority && input.priority !== analysis.suggestedPriority);
    await markAnalysisReviewed(
      reportId,
      adminId,
      input.acceptAiSuggestion && !corrected ? 'ACCEPTED' : corrected ? 'CORRECTED' : 'ACCEPTED'
    );
  }

  if (input.adminNotes !== undefined) report.adminNotes = input.adminNotes;
  if (input.requestInformation) report.informationRequested = true;

  if (report.status === ReportStatus.SUBMITTED) {
    const fromStatus = report.status;
    report.status = ReportStatus.UNDER_REVIEW;
    await recordStatusChange({
      reportId: report.id,
      fromStatus,
      toStatus: ReportStatus.UNDER_REVIEW,
      changedBy: adminId,
      reason: input.reason,
    });
  }

  await report.save();
  await notifyVerifiedNgosOfPriorityReport(report);
  return getReportDetail(report.id, { id: adminId, role: UserRole.ADMIN });
}

export async function updateReportStatus(
  reportId: string,
  adminId: string,
  input: { status: ReportStatus; reason: string; duplicateOf?: string }
) {
  const report = await Report.findById(reportId);
  if (!report) throw new ApiError(404, 'Report not found');

  if (report.status === input.status) {
    throw new ApiError(400, 'Report is already in the requested status');
  }

  const allowed = STATUS_TRANSITIONS[report.status] ?? [];
  if (!allowed.includes(input.status)) {
    throw new ApiError(
      400,
      `Cannot change status from ${report.status} to ${input.status}`
    );
  }

  if (input.status === ReportStatus.ASSIGNED && !report.assignedWorkerId) {
    throw new ApiError(400, 'Assign a field worker before setting status to ASSIGNED');
  }

  if (input.status === ReportStatus.DUPLICATE) {
    if (!input.duplicateOf) {
      throw new ApiError(400, 'duplicateOf is required when marking a report as duplicate');
    }
    if (input.duplicateOf === report.id) {
      throw new ApiError(400, 'A report cannot be a duplicate of itself');
    }
    const original = await Report.findById(input.duplicateOf);
    if (!original) throw new ApiError(404, 'Original report not found');
    report.duplicateOf = original._id;
  }

  if (input.status === ReportStatus.RESOLVED) {
    report.awaitingAdminVerification = false;
  }

  const fromStatus = report.status;
  report.status = input.status;
  await report.save();

  if (TERMINAL_STATUSES.includes(input.status) && report.assignmentId) {
    await Assignment.findByIdAndUpdate(report.assignmentId, {
      status:
        input.status === ReportStatus.RESOLVED ? AssignmentStatus.COMPLETED : AssignmentStatus.CANCELLED,
    });
  }

  await recordStatusChange({
    reportId: report.id,
    fromStatus,
    toStatus: input.status,
    changedBy: adminId,
    reason: input.reason,
  });

  return getReportDetail(report.id, { id: adminId, role: UserRole.ADMIN });
}

export async function assignReport(
  reportId: string,
  adminId: string,
  input: { workerId: string; notes?: string; reason: string }
) {
  const report = await Report.findById(reportId);
  if (!report) throw new ApiError(404, 'Report not found');
  if (TERMINAL_STATUSES.includes(report.status)) {
    throw new ApiError(400, 'Closed reports cannot be assigned');
  }

  const worker = await User.findById(input.workerId);
  if (!worker || worker.role !== UserRole.FIELD_WORKER || !worker.isActive) {
    throw new ApiError(400, 'Assigned user must be an active field worker');
  }

  if (report.status === ReportStatus.SUBMITTED) {
    const fromStatus = report.status;
    report.status = ReportStatus.UNDER_REVIEW;
    await recordStatusChange({
      reportId: report.id,
      fromStatus,
      toStatus: ReportStatus.UNDER_REVIEW,
      changedBy: adminId,
      reason: 'Moved to review before assignment',
    });
  }

  if (report.assignmentId) {
    await Assignment.findByIdAndUpdate(report.assignmentId, { status: AssignmentStatus.CANCELLED });
  }

  const assignment = await Assignment.create({
    reportId: report.id,
    assignedTo: worker.id,
    assignedBy: adminId,
    notes: input.notes,
    status: AssignmentStatus.ASSIGNED,
  });

  const fromStatus = report.status;
  report.assignedWorkerId = worker._id;
  report.assignmentId = assignment._id;
  report.status = ReportStatus.ASSIGNED;
  report.awaitingAdminVerification = false;
  await report.save();

  if (fromStatus !== ReportStatus.ASSIGNED) {
    await recordStatusChange({
      reportId: report.id,
      fromStatus,
      toStatus: ReportStatus.ASSIGNED,
      changedBy: adminId,
      reason: input.reason,
    });
  }

  return getReportDetail(report.id, { id: adminId, role: UserRole.ADMIN });
}

export async function listMapReports(query: {
  status?: ReportStatus;
  category?: string;
  priority?: ReportPriority;
  assignedTo?: string;
  from?: string;
  to?: string;
  search?: string;
}) {
  const filter: FilterQuery<IReport> = {};
  if (query.status) filter.status = query.status;
  if (query.category) filter.category = query.category;
  if (query.priority) filter.priority = query.priority;
  if (query.assignedTo) filter.assignedWorkerId = query.assignedTo;
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) filter.createdAt.$lte = new Date(query.to);
  }
  if (query.search) {
    const safe = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$or = [
      { referenceCode: new RegExp(safe, 'i') },
      { landmark: new RegExp(safe, 'i') },
      { description: new RegExp(safe, 'i') },
    ];
  }

  const reports = await Report.find(filter)
    .sort({ createdAt: -1 })
    .limit(500)
    .select('referenceCode category status priority latitude longitude createdAt assignedWorkerId landmark');

  return reports;
}
