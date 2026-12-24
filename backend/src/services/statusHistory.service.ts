import { Types } from 'mongoose';
import { StatusHistory } from '../models/StatusHistory';
import { ReportStatus } from '../types/enums';

export async function recordStatusChange(params: {
  reportId: string | Types.ObjectId;
  fromStatus: ReportStatus | null;
  toStatus: ReportStatus;
  changedBy: string | Types.ObjectId;
  reason: string;
}) {
  return StatusHistory.create({
    reportId: params.reportId,
    fromStatus: params.fromStatus,
    toStatus: params.toStatus,
    changedBy: params.changedBy,
    reason: params.reason,
  });
}

export async function getStatusHistory(reportId: string) {
  return StatusHistory.find({ reportId })
    .sort({ createdAt: 1 })
    .populate('changedBy', 'name role');
}
