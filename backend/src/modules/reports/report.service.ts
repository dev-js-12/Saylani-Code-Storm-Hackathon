import { FilterQuery } from 'mongoose';
import { Report, IReport } from '../../models/Report';
import { AIAnalysis } from '../../models/AIAnalysis';
import { WeatherSnapshot } from '../../models/WeatherSnapshot';
import { Assignment } from '../../models/Assignment';
import { analyzeAndStore } from '../ai/ai.service';
import { fetchWeatherForecast, fallbackWeather } from '../../services/weather.service';
import { uploadImageBuffer } from '../../services/cloudinary.service';
import { recordStatusChange, getStatusHistory } from '../../services/statusHistory.service';
import { generateReferenceCode } from '../../utils/reference';
import { toGeoPoint } from '../../utils/geo';
import { ApiError } from '../../utils/ApiError';
import { paginationMeta } from '../../utils/apiResponse';
import { ReportCategory, ReportPriority, ReportStatus, UserRole } from '../../types/enums';
import { assertReportAccess, serializeReport } from './report.access';
import { toIdString } from '../../utils/ids';
import { notifyVerifiedNgosOfPriorityReport } from '../ngos/ngo.service';

export async function createCitizenReport(params: {
  reporterId: string;
  category: ReportCategory;
  description: string;
  latitude: number;
  longitude: number;
  landmark?: string;
  citizenPriorityHint?: ReportPriority;
  image?: Express.Multer.File;
}) {
  let imageUrl: string | undefined;
  let imagePublicId: string | undefined;

  if (params.image) {
    const uploaded = await uploadImageBuffer(params.image.buffer, 'reports');
    imageUrl = uploaded.url;
    imagePublicId = uploaded.publicId;
  }

  const report = await Report.create({
    referenceCode: generateReferenceCode(),
    reporterId: params.reporterId,
    citizenCategory: params.category,
    category: params.category,
    description: params.description,
    imageUrl,
    imagePublicId,
    location: toGeoPoint(params.latitude, params.longitude),
    latitude: params.latitude,
    longitude: params.longitude,
    landmark: params.landmark,
    status: ReportStatus.SUBMITTED,
    priority: params.citizenPriorityHint ?? ReportPriority.MEDIUM,
    citizenPriorityHint: params.citizenPriorityHint,
  });

  await recordStatusChange({
    reportId: report.id,
    fromStatus: null,
    toStatus: ReportStatus.SUBMITTED,
    changedBy: params.reporterId,
    reason: 'Citizen submitted report',
  });

  let weatherHint: string | undefined;
  try {
    const weather = await fetchWeatherForecast(params.latitude, params.longitude);
    const snapshot = await WeatherSnapshot.create({
      reportId: report.id,
      ...weather,
    });
    report.weatherSnapshotId = snapshot._id;
    weatherHint = `precipitation=${weather.precipitation ?? 'n/a'}mm, probability=${
      weather.precipitationProbability ?? 'n/a'
    }%, rain forecast context`;
  } catch (error) {
    const fallback = fallbackWeather(
      params.latitude,
      params.longitude,
      error instanceof Error ? error.message : 'Weather unavailable'
    );
    const snapshot = await WeatherSnapshot.create({
      reportId: report.id,
      ...fallback,
    });
    report.weatherSnapshotId = snapshot._id;
  }

  const analysis = await analyzeAndStore({
    reportId: report.id,
    category: params.category,
    description: params.description,
    landmark: params.landmark,
    latitude: params.latitude,
    longitude: params.longitude,
    weatherHint,
    image: params.image
      ? { buffer: params.image.buffer, mimeType: params.image.mimetype }
      : undefined,
  });

  // AI suggestions stay on the analysis record. Operational category/priority
  // remain under administrator control after human review.
  report.aiAnalysisId = analysis._id;
  await report.save();
  await notifyVerifiedNgosOfPriorityReport(report);

  return getReportDetail(report.id, { id: params.reporterId, role: UserRole.CITIZEN });
}

export async function listMyReports(
  reporterId: string,
  query: { status?: ReportStatus; page: number; limit: number }
) {
  const filter: FilterQuery<IReport> = { reporterId };
  if (query.status) filter.status = query.status;

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    Report.countDocuments(filter),
  ]);

  return {
    items: items.map((item) => serializeReport(item, UserRole.CITIZEN)),
    meta: paginationMeta(query.page, query.limit, total),
  };
}

export async function getReportDetail(reportId: string, user: { id: string; role: UserRole }) {
  const report = await Report.findById(reportId)
    .populate('reporterId', 'name email role')
    .populate('assignedWorkerId', 'name email role');

  if (!report) {
    throw new ApiError(404, 'Report not found');
  }

  assertReportAccess(report, user);

  const [analysis, weather, assignment, history] = await Promise.all([
    AIAnalysis.findOne({ reportId: report.id }),
    WeatherSnapshot.findOne({ reportId: report.id }),
    Assignment.findOne({ reportId: report.id, status: { $ne: 'CANCELLED' } }).sort({ createdAt: -1 }),
    getStatusHistory(report.id),
  ]);

  const payload: Record<string, unknown> = {
    report: serializeReport(report, user.role),
    analysis,
    weather,
    assignment: user.role === UserRole.CITIZEN ? assignment && {
      status: assignment.status,
      completedAt: assignment.completedAt,
      afterImages: assignment.afterImages,
    } : assignment,
    statusHistory: history.map((entry) => {
      const changedBy = entry.changedBy as unknown as { name?: string; role?: string };
      return {
        id: entry.id,
        fromStatus: entry.fromStatus,
        toStatus: entry.toStatus,
        reason: user.role === UserRole.CITIZEN ? entry.reason : entry.reason,
        createdAt: entry.createdAt,
        actorRole: changedBy?.role ?? null,
        actorName: user.role === UserRole.ADMIN ? changedBy?.name ?? null : undefined,
      };
    }),
  };

  if (user.role === UserRole.CITIZEN) {
    const reportJson = payload.report as Record<string, unknown>;
    if (reportJson.reporterId && typeof reportJson.reporterId === 'object') {
      const reporter = reportJson.reporterId as Record<string, unknown>;
      reportJson.reporterId = { id: reporter._id ?? reporter.id, name: reporter.name };
    }
  }

  return payload;
}

export async function addCitizenInformation(params: {
  reportId: string;
  citizenId: string;
  message: string;
  image?: Express.Multer.File;
}) {
  const report = await Report.findById(params.reportId);
  if (!report) {
    throw new ApiError(404, 'Report not found');
  }
  if (report.reporterId.toString() !== params.citizenId) {
    throw new ApiError(403, 'You can only update your own reports');
  }
  const closed: ReportStatus[] = [ReportStatus.RESOLVED, ReportStatus.REJECTED, ReportStatus.DUPLICATE];
  if (closed.includes(report.status)) {
    throw new ApiError(400, 'This report is closed and cannot accept additional information');
  }

  let imageUrl: string | undefined;
  let imagePublicId: string | undefined;
  if (params.image) {
    const uploaded = await uploadImageBuffer(params.image.buffer, 'citizen-updates');
    imageUrl = uploaded.url;
    imagePublicId = uploaded.publicId;
  }

  report.citizenUpdates.push({
    message: params.message,
    imageUrl,
    imagePublicId,
    createdAt: new Date(),
  });
  report.informationRequested = false;
  await report.save();

  return getReportDetail(report.id, { id: params.citizenId, role: UserRole.CITIZEN });
}

export async function listPublicReports(query: {
  category?: ReportCategory;
  status?: ReportStatus;
  latitude?: number;
  longitude?: number;
  radiusMeters?: number;
  page: number;
  limit: number;
}) {
  const filter: FilterQuery<IReport> = {
    status: { $nin: [ReportStatus.REJECTED, ReportStatus.DUPLICATE] },
  };
  if (query.category) filter.category = query.category;
  if (query.status) filter.status = query.status;

  if (query.latitude !== undefined && query.longitude !== undefined) {
    filter.location = {
      $near: {
        $geometry: { type: 'Point', coordinates: [query.longitude, query.latitude] },
        $maxDistance: query.radiusMeters ?? 10000,
      },
    };
  }

  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    Report.find(filter)
      .sort(query.latitude !== undefined ? undefined : { createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .select('title referenceCode category status priority latitude longitude landmark description imageUrl createdAt isDemo'),
    Report.countDocuments(
      query.latitude !== undefined
        ? {
            ...filter,
            location: {
              $geoWithin: {
                $centerSphere: [
                  [query.longitude!, query.latitude!],
                  (query.radiusMeters ?? 10000) / 6378100,
                ],
              },
            },
          }
        : filter
    ),
  ]);

  return {
    items: items.map((item) => ({
      id: item.id,
      title: item.title || item.landmark || item.referenceCode,
      referenceCode: item.referenceCode,
      category: item.category,
      status: item.status,
      priority: item.priority,
      latitude: Number(item.latitude.toFixed(3)),
      longitude: Number(item.longitude.toFixed(3)),
      landmark: item.landmark || undefined,
      description: item.description,
      imageUrl: item.imageUrl || undefined,
      isDemo: item.isDemo,
      createdAt: item.createdAt,
    })),
    meta: paginationMeta(query.page, query.limit, total),
  };
}

export async function getPublicReportStats() {
  const publicFilter: FilterQuery<IReport> = {
    status: { $nin: [ReportStatus.REJECTED, ReportStatus.DUPLICATE] },
  };

  const [totalPublicReports, resolvedReports, openReports, byCategoryRows] = await Promise.all([
    Report.countDocuments(publicFilter),
    Report.countDocuments({ status: ReportStatus.RESOLVED }),
    Report.countDocuments({
      status: {
        $in: [ReportStatus.SUBMITTED, ReportStatus.UNDER_REVIEW, ReportStatus.ASSIGNED, ReportStatus.IN_PROGRESS],
      },
    }),
    Report.aggregate<{ _id: ReportCategory; count: number }>([
      { $match: publicFilter },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const byCategory = Object.values(ReportCategory).reduce<Record<string, number>>((acc, category) => {
    acc[category] = 0;
    return acc;
  }, {});
  for (const row of byCategoryRows) {
    byCategory[row._id] = row.count;
  }

  return {
    totalPublicReports,
    openReports,
    resolvedReports,
    byCategory,
    disclaimer:
      'These counts summarize public citizen submissions. They are not official incident totals or flood confirmations.',
  };
}

export async function listNearbyReports(
  user: { id: string; role: UserRole },
  query: {
    latitude: number;
    longitude: number;
    radiusMeters: number;
    category?: ReportCategory;
    status?: ReportStatus;
    limit: number;
  }
) {
  const filter: FilterQuery<IReport> = {
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates: [query.longitude, query.latitude] },
        $maxDistance: query.radiusMeters,
      },
    },
  };

  if (query.category) filter.category = query.category;
  if (query.status) filter.status = query.status;

  if (user.role === UserRole.CITIZEN) {
    filter.status = filter.status ?? { $nin: [ReportStatus.REJECTED, ReportStatus.DUPLICATE] };
  }
  if (user.role === UserRole.FIELD_WORKER) {
    filter.assignedWorkerId = user.id;
  }

  const reports = await Report.find(filter).limit(query.limit);

  if (user.role === UserRole.ADMIN) {
    return reports.map((item) => serializeReport(item, UserRole.ADMIN));
  }

  if (user.role === UserRole.FIELD_WORKER) {
    return reports.map((item) => serializeReport(item, UserRole.FIELD_WORKER));
  }

  return reports.map((item) => ({
    id: item.id,
    referenceCode: item.referenceCode,
    category: item.category,
    status: item.status,
    priority: item.priority,
    latitude: toIdString(item.reporterId) === user.id ? item.latitude : Number(item.latitude.toFixed(3)),
    longitude: toIdString(item.reporterId) === user.id ? item.longitude : Number(item.longitude.toFixed(3)),
    isOwn: toIdString(item.reporterId) === user.id,
    createdAt: item.createdAt,
  }));
}
