import { Types } from 'mongoose';
import { env } from '../../config/env';
import { AIAnalysis } from '../../models/AIAnalysis';
import { Report } from '../../models/Report';
import { analyzeReportWithGemini, heuristicFallback } from '../../services/gemini.service';
import { analyzeReportWithOpenRouter } from '../../services/openrouter-analysis';
import { findDuplicateCandidates } from '../../services/duplicate.service';
import { AnalysisStatus, ReportCategory } from '../../types/enums';
import { ApiError } from '../../utils/ApiError';
import { logger } from '../../utils/logger';

export async function analyzeAndStore(params: {
  reportId: string;
  category: ReportCategory;
  description: string;
  landmark?: string;
  latitude: number;
  longitude: number;
  weatherHint?: string;
  image?: { buffer: Buffer; mimeType: string };
}) {
  const duplicates = await findDuplicateCandidates({
    reportId: params.reportId,
    latitude: params.latitude,
    longitude: params.longitude,
    category: params.category,
  });

  try {
    const input = {
      category: params.category,
      description: params.description,
      landmark: params.landmark,
      image: params.image,
      weatherHint: params.weatherHint,
    };

    let result;
    if (params.image && env.isGeminiConfigured) {
      try {
        result = await analyzeReportWithGemini(input);
      } catch (geminiError) {
        logger.warn('Gemini image analysis failed; trying OpenRouter text analysis', geminiError);
        result = env.isOpenRouterConfigured
          ? await analyzeReportWithOpenRouter(input)
          : await analyzeReportWithGemini(input);
      }
    } else if (env.isOpenRouterConfigured) {
      try {
        result = await analyzeReportWithOpenRouter(input);
      } catch (openRouterError) {
        logger.warn('OpenRouter analysis failed; trying Gemini', openRouterError);
        result = await analyzeReportWithGemini(input);
      }
    } else {
      result = await analyzeReportWithGemini(input);
    }

    const analysis = await AIAnalysis.findOneAndUpdate(
      { reportId: params.reportId },
      {
        reportId: params.reportId,
        status: AnalysisStatus.SUCCESS,
        suggestedCategory: result.suggestedCategory,
        summary: result.summary,
        suggestedPriority: result.suggestedPriority,
        confidence: result.confidence,
        reviewRequired: result.reviewRequired || duplicates.length > 0,
        aiModel: env.AI_MODEL,
        provider: env.AI_PROVIDER,
        visibleEvidence: result.visibleEvidence,
        extractedDetails: result.extractedDetails,
        duplicateCandidates: duplicates,
        fallbackUsed: false,
        errorMessage: undefined,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await Report.findByIdAndUpdate(params.reportId, { aiAnalysisId: analysis._id });
    return analysis;
  } catch (error) {
    logger.warn('AI analysis failed; storing fallback suggestion', error);
    const fallback = heuristicFallback({
      category: params.category,
      description: params.description,
      landmark: params.landmark,
      image: params.image,
      weatherHint: params.weatherHint,
    });

    const analysis = await AIAnalysis.findOneAndUpdate(
      { reportId: params.reportId },
      {
        reportId: params.reportId,
        status: env.isGeminiConfigured || env.isOpenRouterConfigured ? AnalysisStatus.FAILED : AnalysisStatus.SKIPPED,
        suggestedCategory: fallback.suggestedCategory,
        summary: fallback.summary,
        suggestedPriority: fallback.suggestedPriority,
        confidence: fallback.confidence,
        reviewRequired: true,
        aiModel: env.AI_MODEL,
        provider: env.AI_PROVIDER,
        visibleEvidence: fallback.visibleEvidence,
        extractedDetails: fallback.extractedDetails,
        duplicateCandidates: duplicates,
        fallbackUsed: true,
        errorMessage: error instanceof Error ? error.message : 'AI analysis failed',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await Report.findByIdAndUpdate(params.reportId, { aiAnalysisId: analysis._id });
    return analysis;
  }
}

export async function getAnalysisForReport(reportId: string) {
  const analysis = await AIAnalysis.findOne({ reportId }).populate('reviewedBy', 'name role');
  if (!analysis) {
    throw new ApiError(404, 'AI analysis not found for this report');
  }
  return analysis;
}

export async function markAnalysisReviewed(
  reportId: string,
  adminId: string,
  decision: 'ACCEPTED' | 'CORRECTED'
) {
  const analysis = await AIAnalysis.findOneAndUpdate(
    { reportId },
    {
      reviewedBy: new Types.ObjectId(adminId),
      reviewedAt: new Date(),
      reviewDecision: decision,
      reviewRequired: false,
    },
    { new: true }
  );

  if (!analysis) {
    throw new ApiError(404, 'AI analysis not found for this report');
  }
  return analysis;
}
