import { Assignment } from '../../models/Assignment';
import { Report } from '../../models/Report';
import { recordStatusChange } from '../../services/statusHistory.service';
import { uploadImageBuffer } from '../../services/cloudinary.service';
import { AssignmentStatus, ReportStatus, UserRole } from '../../types/enums';
import { ApiError } from '../../utils/ApiError';
import { paginationMeta } from '../../utils/apiResponse';
import { getReportDetail } from '../reports/report.service';

async function getOwnedAssignment(assignmentId: string, workerId: string) {
  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) throw new ApiError(404, 'Assignment not found');
  if (assignment.assignedTo.toString() !== workerId) {
    throw new ApiError(403, 'You can only access your own assignments');
  }
  if (assignment.status === AssignmentStatus.CANCELLED) {
    throw new ApiError(400, 'This assignment is no longer active');
  }
  return assignment;
}

export async function listWorkerAssignments(
  workerId: string,
  query: { status?: AssignmentStatus; page: number; limit: number }
) {
  const filter: Record<string, unknown> = { assignedTo: workerId };
  if (query.status) filter.status = query.status;
  else filter.status = { $ne: AssignmentStatus.CANCELLED };

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Assignment.find(filter)
      .sort({ assignedAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .populate('reportId'),
    Assignment.countDocuments(filter),
  ]);

  return { items, meta: paginationMeta(query.page, query.limit, total) };
}

export async function getWorkerAssignment(assignmentId: string, workerId: string) {
  const assignment = await getOwnedAssignment(assignmentId, workerId);
  const report = await getReportDetail(assignment.reportId.toString(), {
    id: workerId,
    role: UserRole.FIELD_WORKER,
  });
  return { assignment, ...report };
}

export async function updateWorkerAssignmentStatus(
  assignmentId: string,
  workerId: string,
  input: { status: AssignmentStatus; reason: string }
) {
  const assignment = await getOwnedAssignment(assignmentId, workerId);
  const report = await Report.findById(assignment.reportId);
  if (!report) throw new ApiError(404, 'Report not found');

  if (input.status === AssignmentStatus.ACCEPTED) {
    if (assignment.status !== AssignmentStatus.ASSIGNED) {
      throw new ApiError(400, 'Only newly assigned tasks can be accepted');
    }
    assignment.status = AssignmentStatus.ACCEPTED;
    assignment.acceptedAt = new Date();
    await assignment.save();

    if (report.status === ReportStatus.ASSIGNED) {
      const fromStatus = report.status;
      report.status = ReportStatus.IN_PROGRESS;
      await report.save();
      await recordStatusChange({
        reportId: report.id,
        fromStatus,
        toStatus: ReportStatus.IN_PROGRESS,
        changedBy: workerId,
        reason: input.reason,
      });
    }
  } else if (input.status === AssignmentStatus.IN_PROGRESS) {
    const allowed: AssignmentStatus[] = [
      AssignmentStatus.ACCEPTED,
      AssignmentStatus.ASSIGNED,
      AssignmentStatus.IN_PROGRESS,
    ];
    if (!allowed.includes(assignment.status)) {
      throw new ApiError(400, 'This assignment cannot be moved to in progress');
    }
    assignment.status = AssignmentStatus.IN_PROGRESS;
    if (!assignment.acceptedAt) assignment.acceptedAt = new Date();
    await assignment.save();

    if (report.status === ReportStatus.ASSIGNED) {
      const fromStatus = report.status;
      report.status = ReportStatus.IN_PROGRESS;
      await report.save();
      await recordStatusChange({
        reportId: report.id,
        fromStatus,
        toStatus: ReportStatus.IN_PROGRESS,
        changedBy: workerId,
        reason: input.reason,
      });
    }
  } else {
    throw new ApiError(400, 'Unsupported assignment status update');
  }

  return getWorkerAssignment(assignment.id, workerId);
}

export async function addProgressNote(assignmentId: string, workerId: string, note: string) {
  const assignment = await getOwnedAssignment(assignmentId, workerId);
  if (assignment.status === AssignmentStatus.COMPLETED) {
    throw new ApiError(400, 'Completed assignments cannot receive new notes');
  }
  assignment.progressNotes.push({
    note,
    createdBy: assignment.assignedTo,
    createdAt: new Date(),
  });
  if (assignment.status === AssignmentStatus.ACCEPTED || assignment.status === AssignmentStatus.ASSIGNED) {
    assignment.status = AssignmentStatus.IN_PROGRESS;
  }
  await assignment.save();

  const report = await Report.findById(assignment.reportId);
  if (report && report.status === ReportStatus.ASSIGNED) {
    const fromStatus = report.status;
    report.status = ReportStatus.IN_PROGRESS;
    await report.save();
    await recordStatusChange({
      reportId: report.id,
      fromStatus,
      toStatus: ReportStatus.IN_PROGRESS,
      changedBy: workerId,
      reason: 'Field worker added a progress note',
    });
  }

  return assignment;
}

export async function addEvidenceImage(
  assignmentId: string,
  workerId: string,
  kind: 'before' | 'after',
  file: Express.Multer.File
) {
  const assignment = await getOwnedAssignment(assignmentId, workerId);
  if (assignment.status === AssignmentStatus.COMPLETED) {
    throw new ApiError(400, 'Completed assignments cannot receive new images');
  }

  const uploaded = await uploadImageBuffer(file.buffer, `evidence/${kind}`);
  const image = { url: uploaded.url, publicId: uploaded.publicId, uploadedAt: new Date() };
  if (kind === 'before') assignment.beforeImages.push(image);
  else assignment.afterImages.push(image);
  await assignment.save();
  return assignment;
}

export async function submitCompletion(
  assignmentId: string,
  workerId: string,
  completionReport: string
) {
  const assignment = await getOwnedAssignment(assignmentId, workerId);
  if (assignment.status === AssignmentStatus.COMPLETED) {
    throw new ApiError(400, 'Completion has already been submitted');
  }
  if (assignment.afterImages.length === 0) {
    throw new ApiError(400, 'Upload at least one after image before submitting completion');
  }

  assignment.status = AssignmentStatus.COMPLETED;
  assignment.completionReport = completionReport;
  assignment.completedAt = new Date();
  await assignment.save();

  const report = await Report.findById(assignment.reportId);
  if (!report) throw new ApiError(404, 'Report not found');

  if (report.status === ReportStatus.ASSIGNED) {
    const fromStatus = report.status;
    report.status = ReportStatus.IN_PROGRESS;
    await recordStatusChange({
      reportId: report.id,
      fromStatus,
      toStatus: ReportStatus.IN_PROGRESS,
      changedBy: workerId,
      reason: 'Field worker submitted completion evidence',
    });
  }

  report.awaitingAdminVerification = true;
  await report.save();

  return getWorkerAssignment(assignment.id, workerId);
}
