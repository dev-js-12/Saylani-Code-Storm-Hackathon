import { Report } from '../../models/Report';
import { User } from '../../models/User';
import { NGO } from '../../models/NGO';
import { NGOVerificationStatus, ReportPriority, ReportStatus, UserRole } from '../../types/enums';

export async function getDashboardSummary() {
  const [
    totalReports,
    openReports,
    resolvedReports,
    rejectedReports,
    duplicateReports,
    awaitingVerification,
    byStatus,
    byCategory,
    byPriority,
    recentReports,
    workers,
    citizens,
    activeNgos,
    highPriority,
  ] = await Promise.all([
    Report.countDocuments(),
    Report.countDocuments({
      status: {
        $in: [
          ReportStatus.SUBMITTED,
          ReportStatus.UNDER_REVIEW,
          ReportStatus.ASSIGNED,
          ReportStatus.IN_PROGRESS,
        ],
      },
    }),
    Report.countDocuments({ status: ReportStatus.RESOLVED }),
    Report.countDocuments({ status: ReportStatus.REJECTED }),
    Report.countDocuments({ status: ReportStatus.DUPLICATE }),
    Report.countDocuments({ awaitingAdminVerification: true, status: ReportStatus.IN_PROGRESS }),
    Report.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Report.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
    Report.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
    Report.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .select('referenceCode category status priority createdAt'),
    User.countDocuments({ role: UserRole.FIELD_WORKER, isActive: true }),
    User.countDocuments({ role: UserRole.CITIZEN, isActive: true }),
    NGO.countDocuments({ verificationStatus: NGOVerificationStatus.VERIFIED }),
    Report.countDocuments({
      priority: ReportPriority.HIGH,
      status: { $nin: [ReportStatus.RESOLVED, ReportStatus.REJECTED, ReportStatus.DUPLICATE] },
    }),
  ]);

  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const last7Days = await Report.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const clusters = await Report.aggregate([
    {
      $match: {
        status: { $nin: [ReportStatus.REJECTED, ReportStatus.DUPLICATE] },
        category: 'WATERLOGGING',
      },
    },
    {
      $group: {
        _id: {
          lat: { $round: ['$latitude', 2] },
          lng: { $round: ['$longitude', 2] },
        },
        count: { $sum: 1 },
      },
    },
    { $match: { count: { $gte: 2 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);

  return {
    totals: {
      totalReports,
      openReports,
      resolvedReports,
      rejectedReports,
      duplicateReports,
      awaitingVerification,
      fieldWorkers: workers,
      citizens,
      activeNgos,
      highPriority,
    },
    byStatus: Object.fromEntries(byStatus.map((row) => [row._id, row.count])),
    byCategory: Object.fromEntries(byCategory.map((row) => [row._id, row.count])),
    byPriority: Object.fromEntries(byPriority.map((row) => [row._id, row.count])),
    last7Days,
    waterloggingClusters: clusters.map((row) => ({
      latitude: row._id.lat,
      longitude: row._id.lng,
      count: row.count,
      note: 'Cluster counts represent submissions, not verified incidents',
    })),
    recentReports,
    disclaimer:
      'Analytics summarize citizen submissions. They are not official incident counts or flood confirmations.',
  };
}
