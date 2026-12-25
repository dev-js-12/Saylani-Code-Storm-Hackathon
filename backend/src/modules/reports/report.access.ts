import { IReport } from '../../models/Report';
import { UserRole } from '../../types/enums';
import { ApiError } from '../../utils/ApiError';
import { toIdString } from '../../utils/ids';

export function assertReportAccess(report: IReport, user: { id: string; role: UserRole }) {
  if (user.role === UserRole.ADMIN) {
    return;
  }

  if (user.role === UserRole.CITIZEN && toIdString(report.reporterId) === user.id) {
    return;
  }

  if (
    user.role === UserRole.FIELD_WORKER &&
    report.assignedWorkerId &&
    toIdString(report.assignedWorkerId) === user.id
  ) {
    return;
  }

  throw new ApiError(403, 'You do not have access to this report');
}

export function serializeNgoReport(report: IReport) {
  return {
    id: report.id,
    referenceCode: report.referenceCode,
    title: report.title ?? null,
    category: report.category,
    description: report.description,
    imageUrl: report.imageUrl ?? null,
    latitude: Number(report.latitude.toFixed(3)),
    longitude: Number(report.longitude.toFixed(3)),
    landmark: report.landmark ?? null,
    status: report.status,
    priority: report.priority,
    createdAt: report.createdAt,
  };
}

export function serializeReport(report: IReport, role: UserRole) {
  const json = report.toJSON() as Record<string, unknown>;

  if (role === UserRole.CITIZEN) {
    delete json.adminNotes;
  }

  return json;
}
