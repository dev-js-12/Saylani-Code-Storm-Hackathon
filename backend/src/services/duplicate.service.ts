import { Types } from 'mongoose';
import { env } from '../config/env';
import { Report } from '../models/Report';
import { DuplicateCandidate } from '../models/AIAnalysis';
import { ReportCategory, ReportStatus } from '../types/enums';
import { haversineMeters } from '../utils/geo';
import { logger } from '../utils/logger';

export async function findDuplicateCandidates(params: {
  reportId?: string;
  latitude: number;
  longitude: number;
  category: ReportCategory;
  createdAt?: Date;
}): Promise<DuplicateCandidate[]> {
  const since = new Date(
    (params.createdAt ?? new Date()).getTime() - env.DUPLICATE_WINDOW_HOURS * 60 * 60 * 1000
  );

  let nearby;
  try {
    nearby = await Report.find({
      ...(params.reportId ? { _id: { $ne: params.reportId } } : {}),
      status: { $nin: [ReportStatus.REJECTED, ReportStatus.DUPLICATE] },
      createdAt: { $gte: since },
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [params.longitude, params.latitude] },
          $maxDistance: env.DUPLICATE_RADIUS_METERS,
        },
      },
    })
      .limit(10)
      .select('referenceCode category latitude longitude createdAt status');
  } catch (error) {
    logger.warn('Duplicate geo query failed; continuing without candidates', error);
    return [];
  }

  return nearby
    .map((report) => {
      const distanceMeters = haversineMeters(
        params.latitude,
        params.longitude,
        report.latitude,
        report.longitude
      );
      const ageHours = Math.abs(Date.now() - report.createdAt.getTime()) / 36e5;
      let score = 0;
      const reasons: string[] = [];

      if (distanceMeters <= 150) {
        score += 0.5;
        reasons.push('very close location');
      } else {
        score += 0.3;
        reasons.push('nearby location');
      }

      if (report.category === params.category) {
        score += 0.3;
        reasons.push('same category');
      }

      if (ageHours <= 24) {
        score += 0.2;
        reasons.push('submitted within 24 hours');
      } else {
        score += 0.1;
        reasons.push('submitted within duplicate window');
      }

      return {
        reportId: report._id as Types.ObjectId,
        referenceCode: report.referenceCode,
        distanceMeters: Math.round(distanceMeters),
        score: Number(score.toFixed(2)),
        reason: reasons.join(', '),
      };
    })
    .filter((candidate) => candidate.score >= 0.6)
    .sort((a, b) => b.score - a.score);
}
