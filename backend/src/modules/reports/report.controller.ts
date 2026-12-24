import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import {
  addCitizenInformation,
  createCitizenReport,
  getReportDetail,
  listMyReports,
  listNearbyReports,
  listPublicReports,
  getPublicReportStats,
} from './report.service';
import { ReportCategory, ReportStatus } from '../../types/enums';
import { getAnalysisForReport } from '../ai/ai.service';
import { Report } from '../../models/Report';
import { assertReportAccess } from './report.access';
import { ApiError } from '../../utils/ApiError';
import { WeatherSnapshot } from '../../models/WeatherSnapshot';

export const createReport = asyncHandler(async (req: Request, res: Response) => {
  const result = await createCitizenReport({
    reporterId: req.user!.id,
    ...req.body,
    image: req.file,
  });
  return sendSuccess(res, 201, 'Report submitted', result);
});

export const getMine = asyncHandler(async (req: Request, res: Response) => {
  const result = await listMyReports(
    req.user!.id,
    req.query as unknown as { status?: never; page: number; limit: number }
  );
  return sendSuccess(res, 200, 'Your reports', result.items, result.meta);
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const result = await getReportDetail(req.params.id, req.user!);
  return sendSuccess(res, 200, 'Report details', result);
});

export const addInformation = asyncHandler(async (req: Request, res: Response) => {
  const result = await addCitizenInformation({
    reportId: req.params.id,
    citizenId: req.user!.id,
    message: req.body.message,
    image: req.file,
  });
  return sendSuccess(res, 200, 'Additional information submitted', result);
});

export const getPublic = asyncHandler(async (req: Request, res: Response) => {
  const result = await listPublicReports(
    req.query as unknown as {
      category?: ReportCategory;
      status?: ReportStatus;
      latitude?: number;
      longitude?: number;
      radiusMeters?: number;
      page: number;
      limit: number;
    }
  );
  return sendSuccess(res, 200, 'Public anonymized reports', result.items, result.meta);
});

export const getPublicStats = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await getPublicReportStats();
  return sendSuccess(res, 200, 'Public community statistics', stats);
});

export const getNearby = asyncHandler(async (req: Request, res: Response) => {
  const items = await listNearbyReports(
    req.user!,
    req.query as unknown as {
      latitude: number;
      longitude: number;
      radiusMeters: number;
      limit: number;
    }
  );
  return sendSuccess(res, 200, 'Nearby reports', items);
});

export const getAnalysis = asyncHandler(async (req: Request, res: Response) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found');
  assertReportAccess(report, req.user!);
  const analysis = await getAnalysisForReport(req.params.id);
  return sendSuccess(res, 200, 'AI analysis', analysis);
});

export const getWeatherForReport = asyncHandler(async (req: Request, res: Response) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found');
  assertReportAccess(report, req.user!);
  const weather = await WeatherSnapshot.findOne({ reportId: report.id });
  if (!weather) throw new ApiError(404, 'Weather snapshot not found');
  return sendSuccess(res, 200, 'Weather context for report', weather);
});
