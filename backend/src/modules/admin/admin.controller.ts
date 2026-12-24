import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/apiResponse';
import { analyzeAndStore } from '../ai/ai.service';
import { Report } from '../../models/Report';
import { ApiError } from '../../utils/ApiError';
import { WeatherSnapshot } from '../../models/WeatherSnapshot';
import {
  assignReport,
  listAdminReports,
  listMapReports,
  reviewReport,
  updateReportStatus,
} from './admin.service';
import { getReportDetail } from '../reports/report.service';

export const getAdminReports = asyncHandler(async (req: Request, res: Response) => {
  const result = await listAdminReports(req.query as never);
  return sendSuccess(res, 200, 'Admin reports', result.items, result.meta);
});

export const getAdminReport = asyncHandler(async (req: Request, res: Response) => {
  const result = await getReportDetail(req.params.id, req.user!);
  return sendSuccess(res, 200, 'Admin report details', result);
});

export const patchReview = asyncHandler(async (req: Request, res: Response) => {
  const result = await reviewReport(req.params.id, req.user!.id, req.body);
  return sendSuccess(res, 200, 'Report reviewed', result);
});

export const patchStatus = asyncHandler(async (req: Request, res: Response) => {
  const result = await updateReportStatus(req.params.id, req.user!.id, req.body);
  return sendSuccess(res, 200, 'Report status updated', result);
});

export const postAssign = asyncHandler(async (req: Request, res: Response) => {
  const result = await assignReport(req.params.id, req.user!.id, req.body);
  return sendSuccess(res, 200, 'Report assigned', result);
});

export const getAdminMap = asyncHandler(async (req: Request, res: Response) => {
  const items = await listMapReports(req.query as never);
  return sendSuccess(res, 200, 'Admin map reports', items);
});

export const reanalyze = asyncHandler(async (req: Request, res: Response) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw new ApiError(404, 'Report not found');
  const weather = await WeatherSnapshot.findOne({ reportId: report.id });
  const analysis = await analyzeAndStore({
    reportId: report.id,
    category: report.category,
    description: report.description,
    landmark: report.landmark,
    latitude: report.latitude,
    longitude: report.longitude,
    weatherHint: weather
      ? `precipitation=${weather.precipitation ?? 'n/a'}, probability=${weather.precipitationProbability ?? 'n/a'}`
      : undefined,
  });
  return sendSuccess(res, 200, 'AI analysis refreshed as a suggestion for admin review', analysis);
});
