import { env } from '../config/env';
import { ReportCategory, ReportPriority } from '../types/enums';
import { logger } from '../utils/logger';

export interface GeminiAnalysisInput {
  category: ReportCategory;
  description: string;
  landmark?: string;
  image?: {
    buffer: Buffer;
    mimeType: string;
  };
  weatherHint?: string;
}

export interface GeminiAnalysisResult {
  suggestedCategory: ReportCategory;
  summary: string;
  suggestedPriority: ReportPriority;
  confidence: number;
  reviewRequired: boolean;
  visibleEvidence: string[];
  extractedDetails: {
    duration?: string;
    landmarks?: string;
    impact?: string;
  };
  rawText: string;
}

const ALLOWED_CATEGORIES = new Set(Object.values(ReportCategory));
const ALLOWED_PRIORITIES = new Set(Object.values(ReportPriority));
const TIMEOUT_MS = 25000;

function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1] ?? text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1) {
    throw new Error('AI response did not contain JSON');
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

function clampConfidence(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (Number.isNaN(num)) return 0.4;
  return Math.min(1, Math.max(0, num));
}

export function parseGeminiResult(rawText: string): GeminiAnalysisResult {
  const parsed = extractJson(rawText) as Record<string, unknown>;
  const suggestedCategory = String(parsed.suggestedCategory ?? '').toUpperCase() as ReportCategory;
  const suggestedPriority = String(parsed.suggestedPriority ?? '').toUpperCase() as ReportPriority;

  if (!ALLOWED_CATEGORIES.has(suggestedCategory)) {
    throw new Error('AI returned an unsupported category');
  }
  if (!ALLOWED_PRIORITIES.has(suggestedPriority)) {
    throw new Error('AI returned an unsupported priority');
  }

  const summary = String(parsed.summary ?? '').trim();
  if (!summary) {
    throw new Error('AI returned an empty summary');
  }

  const confidence = clampConfidence(parsed.confidence);
  const reviewRequired =
    Boolean(parsed.reviewRequired) || confidence < 0.7 || suggestedCategory === ReportCategory.OTHER;

  const visibleEvidence = Array.isArray(parsed.visibleEvidence)
    ? parsed.visibleEvidence.map((item) => String(item)).slice(0, 8)
    : [];

  const extracted = (parsed.extractedDetails ?? {}) as Record<string, unknown>;

  return {
    suggestedCategory,
    summary: summary.slice(0, 2000),
    suggestedPriority,
    confidence,
    reviewRequired,
    visibleEvidence,
    extractedDetails: {
      duration: extracted.duration ? String(extracted.duration) : undefined,
      landmarks: extracted.landmarks ? String(extracted.landmarks) : undefined,
      impact: extracted.impact ? String(extracted.impact) : undefined,
    },
    rawText,
  };
}

export function heuristicFallback(input: GeminiAnalysisInput): Omit<GeminiAnalysisResult, 'rawText'> {
  let suggestedPriority: ReportPriority = ReportPriority.MEDIUM;
  if (input.category === ReportCategory.WATERLOGGING && /rain|forecast/i.test(input.weatherHint ?? '')) {
    suggestedPriority = ReportPriority.HIGH;
  }
  if (input.category === ReportCategory.OTHER) {
    suggestedPriority = ReportPriority.MEDIUM;
  }

  return {
    suggestedCategory: input.category,
    summary: input.description.slice(0, 240),
    suggestedPriority,
    confidence: 0.35,
    reviewRequired: true,
    visibleEvidence: [],
    extractedDetails: {
      landmarks: input.landmark,
    },
  };
}

export async function analyzeReportWithGemini(input: GeminiAnalysisInput): Promise<GeminiAnalysisResult> {
  if (!env.isGeminiConfigured) {
    throw new Error('Gemini API key is not configured');
  }

  const prompt = `You are assisting a municipal water-issue triage prototype called WaterWatch AI.
Analyze the citizen report and return ONLY valid JSON. Do not claim certainty beyond the evidence.
Do not mark anything resolved and do not recommend emergency dispatch.

Citizen selected category: ${input.category}
Description: ${input.description}
Landmark: ${input.landmark ?? 'not provided'}
Weather context: ${input.weatherHint ?? 'unavailable'}

Allowed categories: WATER_LEAKAGE, WATER_SHORTAGE, BLOCKED_DRAIN, WATERLOGGING, OTHER
Allowed priorities: LOW, MEDIUM, HIGH

Return JSON with this shape:
{
  "suggestedCategory": "WATERLOGGING",
  "summary": "short factual summary",
  "suggestedPriority": "MEDIUM",
  "confidence": 0.0,
  "reviewRequired": true,
  "visibleEvidence": ["..."],
  "extractedDetails": { "duration": "", "landmarks": "", "impact": "" }
}

Rules:
- If the image is missing or unclear, rely on text and lower confidence.
- If evidence is weak or conflicting, set reviewRequired true.
- confidence is an uncalibrated helper score, not a probability.
- Never invent facts that are not in the image or text.`;

  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  if (input.image) {
    parts.push({
      inline_data: {
        mime_type: input.image.mimeType,
        data: input.image.buffer.toString('base64'),
      },
    });
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      logger.warn('Gemini API error', response.status, body.slice(0, 300));
      throw new Error(`Gemini API request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('\n') ?? '';
    if (!rawText) {
      throw new Error('Gemini returned an empty response');
    }
    return parseGeminiResult(rawText);
  } finally {
    clearTimeout(timeout);
  }
}
